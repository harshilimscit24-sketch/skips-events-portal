require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Event = require('./models/Event');

const seed = async () => {
  await connectDB();

  // 1. Default Admin
  const adminEmail = 'admin@skips.edu.in';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'SKIPS Event Admin',
      email: adminEmail,
      phone: '9876543210',
      enrollmentOrCollege: 'SKIPS University, Ahmedabad',
      password: 'Admin@123',
      role: 'admin',
    });
    console.log('Created default admin:', adminEmail, '/ Admin@123');
  } else {
    console.log('Admin already exists:', adminEmail);
  }

  // 2. Default Volunteer
  const volEmail = 'volunteer@skips.edu.in';
  let volunteer = await User.findOne({ email: volEmail });
  if (!volunteer) {
    volunteer = await User.create({
      name: 'Gate Volunteer 1',
      email: volEmail,
      phone: '9876543211',
      enrollmentOrCollege: 'SKIPS University',
      password: 'Volunteer@123',
      role: 'volunteer',
    });
    console.log('Created default volunteer:', volEmail, '/ Volunteer@123');
  }

  // 3. Sample Events
  const existingEvents = await Event.countDocuments();
  if (existingEvents === 0) {
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await Event.insertMany([
      {
        title: 'SKIPS TechFest 2026: AI & Innovation Summit',
        description:
          'Annual flagship technology summit featuring keynote talks, live AI demos, and student project showcases at SKIPS University, Ahmedabad.',
        posterUrl:
          'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
        date: nextMonth.toISOString().slice(0, 10),
        time: '10:00 AM',
        venue: 'SKIPS Main Auditorium',
        price: 0,
        capacity: 250,
        maxTicketsPerUser: 3,
        registrationDeadline: nextMonth,
        status: 'upcoming',
        category: 'Technology',
        createdBy: admin._id,
      },
      {
        title: 'Navrang Cultural Night 2026',
        description:
          'An evening of music, dance, and cultural performances celebrating talent across SKIPS University.',
        posterUrl:
          'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
        date: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        time: '06:00 PM',
        venue: 'SKIPS Open Amphitheatre',
        price: 199,
        capacity: 400,
        maxTicketsPerUser: 4,
        registrationDeadline: nextMonth,
        status: 'upcoming',
        category: 'Cultural',
        createdBy: admin._id,
      },
      {
        title: 'Startup & Entrepreneurship Bootcamp',
        description:
          'Hands-on workshop on pitching, MVP building, and fundraising with founders and mentors from Ahmedabad.',
        posterUrl:
          'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=900&q=80',
        date: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        time: '02:00 PM',
        venue: 'Seminar Hall B, Block 2',
        price: 0,
        capacity: 120,
        maxTicketsPerUser: 2,
        registrationDeadline: nextMonth,
        status: 'upcoming',
        category: 'Workshop',
        createdBy: admin._id,
      },
    ]);
    console.log('Seeded 3 sample events');
  } else {
    console.log(`Events already exist (${existingEvents}), skipping event seed.`);
  }

  await mongoose.disconnect();
  console.log('Seed completed.');
};

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
