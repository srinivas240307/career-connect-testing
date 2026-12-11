const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  companyLogo: { type: String, default: '' },
  location: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  type: { type: String, enum: ['Full-Time', 'Part-Time', 'Internship'], required: true },
  experience: { type: String, required: true },
  salary: { type: String, required: true },
  description: { type: String, required: true },
  requirements: [{ type: String }],
  responsibilities: [{ type: String }],
  skills: [{ type: String }],
  featured: { type: Boolean, default: false },
  recruiterId: { type: String, required: true },
  companyInfo: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);
