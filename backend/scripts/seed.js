require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');

const seedData = async () => {
  try {
    await connectDB();

    const hubs = [
      {
        name: 'Ahmedabad Central Hub',
        city: 'Ahmedabad',
        pincode: '380001',
        isOperational: true
      },
      {
        name: 'Mumbai Western Hub',
        city: 'Mumbai',
        pincode: '400001',
        isOperational: true
      },
      {
        name: 'Surat Maintenance Hub',
        city: 'Surat',
        pincode: '395003',
        isOperational: false
      }
    ];

    for (const hub of hubs) {
      await Hub.findOneAndUpdate(
        { name: hub.name, city: hub.city },
        { $setOnInsert: hub },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log('Seeded hubs (2 operational, 1 non-operational).');

    const agentEmail = 'agent@swiftparcel.in';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      const hashedPassword = await bcrypt.hash('Agent@123', 10);
      await Customer.create({
        name: 'SwiftParcel Agent',
        email: agentEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent'
      });
      console.log('Seeded agent account: agent@swiftparcel.in / Agent@123');
    } else {
      console.log('Agent account already exists.');
    }

    const customerEmail = 'customer@swiftparcel.in';
    const existingCustomer = await Customer.findOne({ email: customerEmail });
    if (!existingCustomer) {
      const hashedPassword = await bcrypt.hash('Customer@123', 10);
      await Customer.create({
        name: 'Demo Customer',
        email: customerEmail,
        password: hashedPassword,
        phone: '9123456780',
        role: 'customer'
      });
      console.log('Seeded demo customer account: customer@swiftparcel.in / Customer@123');
    } else {
      console.log('Demo customer account already exists.');
    }

    await mongoose.connection.close();
    console.log('Seed complete.');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

seedData();
