const express = require('express');
const crypto = require('crypto');
const Application = require('../models/Application');
const Job = require('../models/Job');
const User = require('../models/User');
const { isFallback, getFallbackData, saveFallback } = require('../config/db');
const { authenticate, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/applications/apply/:jobId - Apply for a job (Job Seeker)
router.post('/apply/:jobId', authenticate, authorizeRole('seeker'), async (req, res) => {
  try {
    const { jobId } = req.params;
    const { coverNote } = req.body;

    let job, seeker;
    if (isFallback()) {
      const db = getFallbackData();
      job = db.jobs.find(j => j._id === jobId);
      seeker = db.users.find(u => u._id === req.user.id);
      if (!job) return res.status(404).json({ error: 'Job not found.' });

      const existing = db.applications.find(a => a.jobId === jobId && a.seekerId === req.user.id);
      if (existing) return res.status(409).json({ error: 'You have already applied for this job.' });

      const app = {
        _id: crypto.randomUUID(),
        jobId,
        seekerId: req.user.id,
        recruiterId: job.recruiterId,
        status: 'Pending',
        coverNote: coverNote || '',
        resumeUrl: seeker?.resumeUrl || '',
        resumeName: seeker?.resumeName || '',
        createdAt: new Date().toISOString()
      };
      db.applications.unshift(app);
      saveFallback();
      return res.status(201).json({ application: { ...app, id: app._id }, message: 'Application submitted successfully!' });
    }

    job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    seeker = await User.findById(req.user.id);

    const existing = await Application.findOne({ jobId, seekerId: req.user.id });
    if (existing) return res.status(409).json({ error: 'You have already applied for this job.' });

    const app = await Application.create({
      jobId,
      seekerId: req.user.id,
      recruiterId: job.recruiterId,
      coverNote: coverNote || '',
      resumeUrl: seeker?.resumeUrl || '',
      resumeName: seeker?.resumeName || ''
    });
    res.status(201).json({ application: app, message: 'Application submitted successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit application.' });
  }
});

// GET /api/applications/my - Seeker's applied jobs
router.get('/my', authenticate, authorizeRole('seeker'), async (req, res) => {
  try {
    let apps, jobs;
    if (isFallback()) {
      const db = getFallbackData();
      apps = db.applications.filter(a => a.seekerId === req.user.id);
      jobs = db.jobs;
    } else {
      apps = await Application.find({ seekerId: req.user.id }).sort({ createdAt: -1 });
      jobs = await Job.find();
    }

    const jobMap = new Map(jobs.map(j => [(j._id || j.id).toString(), j]));
    const enriched = apps.map(a => {
      const obj = a.toObject ? a.toObject() : { ...a };
      obj.id = (obj._id || obj.id).toString();
      const job = jobMap.get(obj.jobId);
      obj.job = job ? {
        id: (job._id || job.id).toString(),
        title: job.title,
        company: job.company,
        location: job.location,
        type: job.type,
        salary: job.salary
      } : null;
      return obj;
    });

    res.json({ applications: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load applications.' });
  }
});

// POST /api/applications/save/:jobId - Toggle save/bookmark job (Job Seeker)
router.post('/save/:jobId', authenticate, authorizeRole('seeker'), async (req, res) => {
  try {
    const { jobId } = req.params;

    if (isFallback()) {
      const db = getFallbackData();
      const user = db.users.find(u => u._id === req.user.id);
      if (!user) return res.status(404).json({ error: 'User not found.' });
      user.savedJobs = user.savedJobs || [];
      const idx = user.savedJobs.indexOf(jobId);
      let saved;
      if (idx === -1) {
        user.savedJobs.push(jobId);
        saved = true;
      } else {
        user.savedJobs.splice(idx, 1);
        saved = false;
      }
      saveFallback();
      return res.json({ saved, savedJobs: user.savedJobs });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const idx = user.savedJobs.indexOf(jobId);
    let saved;
    if (idx === -1) {
      user.savedJobs.push(jobId);
      saved = true;
    } else {
      user.savedJobs.splice(idx, 1);
      saved = false;
    }
    await user.save();
    res.json({ saved, savedJobs: user.savedJobs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update saved jobs.' });
  }
});

// GET /api/applications/saved - Seeker's saved jobs
router.get('/saved', authenticate, authorizeRole('seeker'), async (req, res) => {
  try {
    let user, jobs;
    if (isFallback()) {
      const db = getFallbackData();
      user = db.users.find(u => u._id === req.user.id);
      const savedIds = user?.savedJobs || [];
      jobs = db.jobs.filter(j => savedIds.includes(j._id));
    } else {
      user = await User.findById(req.user.id);
      const savedIds = user?.savedJobs || [];
      jobs = await Job.find({ _id: { $in: savedIds } });
    }

    const result = jobs.map(j => {
      const obj = j.toObject ? j.toObject() : { ...j };
      obj.id = (obj._id || obj.id).toString();
      return obj;
    });
    res.json({ jobs: result });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load saved jobs.' });
  }
});

// GET /api/applications/recruiter - Applicants for recruiter's jobs
router.get('/recruiter', authenticate, authorizeRole('recruiter'), async (req, res) => {
  try {
    let apps, jobs, users;
    if (isFallback()) {
      const db = getFallbackData();
      apps = db.applications.filter(a => a.recruiterId === req.user.id);
      jobs = db.jobs;
      users = db.users;
    } else {
      apps = await Application.find({ recruiterId: req.user.id }).sort({ createdAt: -1 });
      jobs = await Job.find({ recruiterId: req.user.id });
      users = await User.find({ role: 'seeker' });
    }

    const jobMap = new Map(jobs.map(j => [(j._id || j.id).toString(), j]));
    const userMap = new Map(users.map(u => [(u._id || u.id).toString(), u]));

    const enriched = apps.map(a => {
      const obj = a.toObject ? a.toObject() : { ...a };
      obj.id = (obj._id || obj.id).toString();
      const job = jobMap.get(obj.jobId);
      const seeker = userMap.get(obj.seekerId);
      obj.jobTitle = job ? job.title : 'Unknown Role';
      obj.seeker = seeker ? {
        id: (seeker._id || seeker.id).toString(),
        name: seeker.name,
        email: seeker.email,
        title: seeker.title,
        location: seeker.location,
        skills: seeker.skills || [],
        resumeUrl: obj.resumeUrl || seeker.resumeUrl || '',
        resumeName: obj.resumeName || seeker.resumeName || ''
      } : null;
      return obj;
    });

    res.json({ applications: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load applicants.' });
  }
});

// PATCH /api/applications/:id/status - Update application status (Recruiter)
router.patch('/:id/status', authenticate, authorizeRole('recruiter'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Shortlisted', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    if (isFallback()) {
      const db = getFallbackData();
      const app = db.applications.find(a => a._id === req.params.id);
      if (!app) return res.status(404).json({ error: 'Application not found.' });
      if (app.recruiterId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to update this application.' });
      }
      app.status = status;
      saveFallback();
      return res.json({ application: { ...app, id: app._id } });
    }

    const app = await Application.findById(req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found.' });
    if (app.recruiterId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this application.' });
    }
    app.status = status;
    await app.save();
    res.json({ application: app });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

module.exports = router;
