const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  jobId: { type: String, required: true },
  seekerId: { type: String, required: true },
  recruiterId: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Shortlisted', 'Rejected'], default: 'Pending' },
  coverNote: { type: String, default: '' },
  resumeUrl: { type: String, default: '' },
  resumeName: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);
