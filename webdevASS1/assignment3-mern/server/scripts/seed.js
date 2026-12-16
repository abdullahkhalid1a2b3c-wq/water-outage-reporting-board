import 'dotenv/config';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import { User } from '../src/models/User.js';
import { Report } from '../src/models/Report.js';
import { Confirmation } from '../src/models/Confirmation.js';
import { Notice } from '../src/models/Notice.js';
import { hashPassword } from '../src/utils/password.js';

export async function seedDatabase() {
  await Promise.all([
    Confirmation.deleteMany({}),
    Notice.deleteMany({}),
    Report.deleteMany({}),
    User.deleteMany({}),
  ]);

  const now = Date.now();
  const hour = 3600 * 1000;
  const ago = (ms) => new Date(now - ms);

  const [adminHash, res1Hash, res2Hash] = await Promise.all([
    hashPassword('Admin#2026'),
    hashPassword('Resident#2026'),
    hashPassword('Resident#2027'),
  ]);

  const [admin, resident1, resident2] = await User.create([
    {
      username: 'admin',
      email: 'admin@waterboard.local',
      passwordHash: adminHash,
      role: 'admin',
      displayName: 'Municipal Admin',
    },
    {
      username: 'resident1',
      email: 'resident1@waterboard.local',
      passwordHash: res1Hash,
      role: 'resident',
      displayName: 'Ayesha Khan',
    },
    {
      username: 'resident2',
      email: 'resident2@waterboard.local',
      passwordHash: res2Hash,
      role: 'resident',
      displayName: 'Bilal Ahmed',
    },
  ]);

  const reportsData = [
    {
      area: 'Block A',
      issueType: 'no-water',
      description: 'Complete water outage across streets 4 through 8 since early this morning.',
      contact: '03001234567',
      timeNoticed: ago(8 * hour),
      status: 'verified',
      verified: true,
      owner: resident1._id,
      source: 'resident',
      reportCount: 5,
      createdAt: ago(7 * hour),
      updatedAt: ago(2 * hour),
      history: [
        { status: 'reported', verified: false, changedBy: resident1._id, changedAt: ago(7 * hour), reason: 'Initial report' },
        { status: 'verified', verified: true, changedBy: admin._id, changedAt: ago(2 * hour), reason: 'Auto-verified at 3 confirmations' },
      ],
    },
    {
      area: 'Block B',
      issueType: 'low-pressure',
      description: 'Very weak water flow on 2nd floor apartments. Pumps cannot fill overhead tanks.',
      contact: '03217654321',
      timeNoticed: ago(2 * hour),
      status: 'reported',
      verified: false,
      owner: resident1._id,
      source: 'resident',
      reportCount: 1,
      createdAt: ago(1.5 * hour),
      updatedAt: ago(1.5 * hour),
      history: [
        { status: 'reported', verified: false, changedBy: resident1._id, changedAt: ago(1.5 * hour), reason: 'Initial report' },
      ],
    },
    {
      area: 'Block B',
      issueType: 'low-pressure',
      description: 'Low water pressure noticed in commercial block next to main boulevard.',
      contact: '',
      timeNoticed: ago(1 * hour),
      status: 'reported',
      verified: false,
      owner: resident2._id,
      source: 'resident',
      reportCount: 1,
      createdAt: ago(42 * 60 * 1000),
      updatedAt: ago(42 * 60 * 1000),
      history: [
        { status: 'reported', verified: false, changedBy: resident2._id, changedAt: ago(42 * 60 * 1000), reason: 'Initial report' },
      ],
    },
    {
      area: 'Old Town',
      issueType: 'dirty-water',
      description: 'Brown muddy tap water coming out since yesterday evening. Odor is also present.',
      contact: '03459876543',
      timeNoticed: ago(20 * hour),
      status: 'in-progress',
      verified: true,
      owner: resident2._id,
      source: 'resident',
      reportCount: 3,
      createdAt: ago(18 * hour),
      updatedAt: ago(4 * hour),
      history: [
        { status: 'reported', verified: false, changedBy: resident2._id, changedAt: ago(18 * hour), reason: 'Initial report' },
        { status: 'verified', verified: true, changedBy: admin._id, changedAt: ago(10 * hour), reason: 'Verified by admin' },
        { status: 'in-progress', verified: true, changedBy: admin._id, changedAt: ago(4 * hour), reason: 'Crew dispatched for line flushing' },
      ],
    },
    {
      area: 'Green Park',
      issueType: 'pipe-burst',
      description: 'Underground feeder pipe cracked near community park. Water gushing onto pavement.',
      contact: '',
      timeNoticed: ago(43 * hour),
      status: 'resolved',
      verified: true,
      owner: admin._id,
      source: 'utility staff',
      reportCount: 6,
      createdAt: ago(42 * hour),
      updatedAt: ago(5 * hour),
      history: [
        { status: 'reported', verified: false, changedBy: admin._id, changedAt: ago(42 * hour), reason: 'Initial report' },
        { status: 'in-progress', verified: true, changedBy: admin._id, changedAt: ago(20 * hour), reason: 'Repair crew on site' },
        { status: 'resolved', verified: true, changedBy: admin._id, changedAt: ago(5 * hour), reason: 'Main line repaired and pressure restored' },
      ],
    },
    {
      area: 'Station Colony',
      issueType: 'no-water',
      description: 'Supply cut off without prior warning near railway colony quarters.',
      contact: '03124567890',
      timeNoticed: ago(33 * hour),
      status: 'stale',
      verified: false,
      owner: resident1._id,
      source: 'resident',
      reportCount: 1,
      createdAt: ago(32 * hour),
      updatedAt: ago(28 * hour),
      history: [
        { status: 'reported', verified: false, changedBy: resident1._id, changedAt: ago(32 * hour), reason: 'Initial report' },
        { status: 'stale', verified: false, changedBy: admin._id, changedAt: ago(28 * hour), reason: 'Flagged stale after 24h without update' },
      ],
    },
    {
      area: 'Market Road',
      issueType: 'pipe-burst',
      description: 'Broken water conduit leaking into side alley. Valve isolation required.',
      contact: '',
      timeNoticed: ago(12 * hour),
      status: 'in-progress',
      verified: true,
      owner: admin._id,
      source: 'utility staff',
      reportCount: 2,
      createdAt: ago(11 * hour),
      updatedAt: ago(3 * hour),
      history: [
        { status: 'reported', verified: false, changedBy: admin._id, changedAt: ago(11 * hour), reason: 'Initial report' },
        { status: 'in-progress', verified: true, changedBy: admin._id, changedAt: ago(3 * hour), reason: 'Valve isolation in progress' },
      ],
    },
    {
      area: 'University Road',
      issueType: 'low-pressure',
      description: 'Fluctuating low water pressure during peak morning hours near student hostel.',
      contact: '',
      timeNoticed: ago(6 * hour),
      status: 'reported',
      verified: false,
      owner: resident2._id,
      source: 'resident',
      reportCount: 1,
      createdAt: ago(5 * hour),
      updatedAt: ago(3 * hour),
      history: [
        { status: 'reported', verified: false, changedBy: resident2._id, changedAt: ago(5 * hour), reason: 'Initial report' },
      ],
    },
  ];

  const createdReports = await Report.insertMany(reportsData, { timestamps: false });

  await Confirmation.insertMany([
    { report: createdReports[0]._id, user: resident2._id },
    { report: createdReports[0]._id, user: admin._id },
    { report: createdReports[3]._id, user: resident1._id },
    { report: createdReports[4]._id, user: resident1._id },
  ]);

  await Notice.insertMany([
    {
      title: 'Booster Pump Assessment in Block B',
      message: 'Multiple low-pressure complaints received for Block B. Technical inspectors deployed.',
      author: admin._id,
      createdAt: ago(40 * 60 * 1000),
    },
    {
      title: 'Line Flushing in Old Town Sector 3',
      message: 'Turbidity investigation underway. Crews are flushing fire hydrants; do not consume tap water unboiled.',
      author: admin._id,
      createdAt: ago(4 * hour),
    },
    {
      title: 'Green Park Pipe Burst Fixed',
      message: 'Maintenance crews replaced the damaged 8-inch main line in Green Park. Normal pressure restored.',
      author: admin._id,
      createdAt: ago(5 * hour),
    },
  ], { timestamps: false });

  return {
    users: 3,
    reports: createdReports.length,
    confirmations: 4,
    notices: 3,
  };
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/water-outage-board';
  await mongoose.connect(uri);
  const counts = await seedDatabase();
  console.log('Seed completed:', counts);
  await mongoose.disconnect();
}
