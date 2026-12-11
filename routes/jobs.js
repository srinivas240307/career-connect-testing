const express = require('express');
const crypto = require('crypto');
const Job = require('../models/Job');
const User = require('../models/User');
const Application = require('../models/Application');
const { isFallback, getFallbackData, saveFallback } = require('../config/db');
const { authenticate, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/jobs/stats - Platform statistics & category counts
router.get('/stats', async (req, res) => {
  try {
    let jobs, users;
    if (isFallback()) {
      const db = getFallbackData();
      jobs = db.jobs;
      users = db.users;
    } else {
      jobs = await Job.find();
      users = await User.find();
    }

    const companies = new Set(jobs.map(j => j.company));
    const candidates = users.filter(u => u.role === 'seeker').length;
    const categoryCounts = {};
    for (const job of jobs) {
      categoryCounts[job.category] = (categoryCounts[job.category] || 0) + 1;
    }

    res.json({
      totalJobs: jobs.length,
      totalCompanies: companies.size,
      totalCandidates: Math.max(candidates, 120), // realistic baseline + registered
      categoryCounts
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load stats.' });
  }
});

// GET /api/jobs/recruiter/my-jobs - Recruiter's posted jobs
router.get('/recruiter/my-jobs', authenticate, authorizeRole('recruiter'), async (req, res) => {
  try {
    let jobs, applications;
    if (isFallback()) {
      const db = getFallbackData();
      jobs = db.jobs.filter(j => j.recruiterId === req.user.id);
      applications = db.applications;
    } else {
      jobs = await Job.find({ recruiterId: req.user.id }).sort({ createdAt: -1 });
      applications = await Application.find({ recruiterId: req.user.id });
    }

    const enriched = jobs.map(j => {
      const obj = j.toObject ? j.toObject() : { ...j };
      const id = (obj._id || obj.id).toString();
      obj.id = id;
      obj.applicantCount = applications.filter(a => a.jobId === id).length;
      return obj;
    });

    res.json({ jobs: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load recruiter jobs.' });
  }
});

// GET /api/jobs - Search and filter jobs
router.get('/', async (req, res) => {
  try {
    const { q, location, category, type, featured } = req.query;
    let jobs;

    if (isFallback()) {
      jobs = [...getFallbackData().jobs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      jobs = await Job.find().sort({ createdAt: -1 });
    }

    let result = jobs.map(j => {
      const obj = j.toObject ? j.toObject() : { ...j };
      obj.id = (obj._id || obj.id).toString();
      return obj;
    });

    if (q) {
      const term = q.toLowerCase().trim();
      result = result.filter(j =>
        j.title.toLowerCase().includes(term) ||
        j.company.toLowerCase().includes(term) ||
        (j.skills || []).some(s => s.toLowerCase().includes(term))
      );
    }
    if (location) {
      const loc = location.toLowerCase().trim();
      result = result.filter(j => j.location.toLowerCase().includes(loc));
    }
    if (category && category !== 'All') {
      result = result.filter(j => j.category.toLowerCase() === category.toLowerCase());
    }
    if (type && type !== 'All') {
      result = result.filter(j => j.type.toLowerCase() === type.toLowerCase());
    }
    if (featured === 'true') {
      result = result.filter(j => j.featured);
    }

    res.json({ jobs: result });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch jobs.' });
  }
});

// GET /api/jobs/:id - Single job details
router.get('/:id', async (req, res) => {
  try {
    let job;
    if (isFallback()) {
      job = getFallbackData().jobs.find(j => j._id === req.params.id || j.id === req.params.id);
    } else {
      job = await Job.findById(req.params.id);
    }
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    const obj = job.toObject ? job.toObject() : { ...job };
    obj.id = (obj._id || obj.id).toString();
    res.json({ job: obj });
  } catch (err) {
    res.status(404).json({ error: 'Job not found.' });
  }
});

// POST /api/jobs - Create a new job (Recruiter only)
router.post('/', authenticate, authorizeRole('recruiter'), async (req, res) => {
  try {
    const {
      title, company, location, category, type, experience, salary,
      description, requirements, responsibilities, skills, companyInfo
    } = req.body;

    if (!title || !company || !location || !category || !type || !experience || !salary || !description) {
      return res.status(400).json({ error: 'Please fill in all required job fields.' });
    }

    const jobData = {
      title: title.trim(),
      company: company.trim(),
      companyLogo: company.trim().charAt(0).toUpperCase(),
      location: location.trim(),
      category: category.trim(),
      type,
      experience: experience.trim(),
      salary: salary.trim(),
      description: description.trim(),
      requirements: Array.isArray(requirements) ? requirements : [],
      responsibilities: Array.isArray(responsibilities) ? responsibilities : [],
      skills: Array.isArray(skills) ? skills : [],
      featured: false,
      recruiterId: req.user.id,
      companyInfo: companyInfo || ''
    };

    if (isFallback()) {
      const db = getFallbackData();
      const newJob = {
        _id: crypto.randomUUID(),
        ...jobData,
        createdAt: new Date().toISOString()
      };
      db.jobs.unshift(newJob);
      saveFallback();
      return res.status(201).json({ job: { ...newJob, id: newJob._id } });
    }

    const job = await Job.create(jobData);
    const obj = job.toObject();
    obj.id = obj._id.toString();
    res.status(201).json({ job: obj });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create job.' });
  }
});

// PUT /api/jobs/:id - Update job (Recruiter owner only)
router.put('/:id', authenticate, authorizeRole('recruiter'), async (req, res) => {
  try {
    if (isFallback()) {
      const db = getFallbackData();
      const idx = db.jobs.findIndex(j => j._id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Job not found.' });
      if (db.jobs[idx].recruiterId !== req.user.id) {
        return res.status(403).json({ error: 'You can only edit your own job postings.' });
      }
      db.jobs[idx] = { ...db.jobs[idx], ...req.body };
      saveFallback();
      return res.json({ job: { ...db.jobs[idx], id: db.jobs[idx]._id } });
    }

    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    if (job.recruiterId !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own job postings.' });
    }
    const updated = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true });
    const obj = updated.toObject();
    obj.id = obj._id.toString();
    res.json({ job: obj });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update job.' });
  }
});

// DELETE /api/jobs/:id - Delete job (Recruiter owner only)
router.delete('/:id', authenticate, authorizeRole('recruiter'), async (req, res) => {
  try {
    if (isFallback()) {
      const db = getFallbackData();
      const idx = db.jobs.findIndex(j => j._id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Job not found.' });
      if (db.jobs[idx].recruiterId !== req.user.id) {
        return res.status(403).json({ error: 'You can only delete your own job postings.' });
      }
      db.jobs.splice(idx, 1);
      db.applications = db.applications.filter(a => a.jobId !== req.params.id);
      saveFallback();
      return res.json({ message: 'Job deleted successfully.' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    if (job.recruiterId !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own job postings.' });
    }
    await Job.findByIdAndDelete(req.params.id);
    await Application.deleteMany({ jobId: req.params.id });
    res.json({ message: 'Job deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete job.' });
  }
});

module.exports = router;
