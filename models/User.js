const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['seeker', 'recruiter'], required: true },
  // Job Seeker fields
  phone: { type: String, default: '' },
  location: { type: String, default: '' },
  title: { type: String, default: '' },
  skills: [{ type: String }],
  experience: { type: String, default: '' },
  bio: { type: String, default: '' },
  resumeUrl: { type: String, default: '' },
  resumeName: { type: String, default: '' },
  savedJobs: [{ type: String }],
  // Recruiter fields
  companyName: { type: String, default: '' },
  companyWebsite: { type: String, default: '' },
  companyIndustry: { type: String, default: '' },
  companyDescription: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
