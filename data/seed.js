const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const { isFallback, getFallbackData, saveFallback } = require('../config/db');

async function seedDatabase() {
  let existingJobsCount = 0;
  if (isFallback()) {
    existingJobsCount = getFallbackData().jobs.length;
  } else {
    existingJobsCount = await Job.countDocuments();
  }

  if (existingJobsCount > 0) return;

  const hashedPassword = await bcrypt.hash('password123', 10);

  const recruiterId = isFallback() ? crypto.randomUUID() : undefined;
  const seekerId = isFallback() ? crypto.randomUUID() : undefined;

  const demoRecruiter = {
    ...(recruiterId ? { _id: recruiterId } : {}),
    name: 'Sarah Jenkins',
    email: 'recruiter@careerconnect.com',
    password: hashedPassword,
    role: 'recruiter',
    location: 'San Francisco, CA',
    companyName: 'TechNova Solutions',
    companyWebsite: 'https://technova.example.com',
    companyIndustry: 'Cloud & AI Software',
    companyDescription: 'TechNova builds next-generation cloud infrastructure and developer tools used by thousands of teams worldwide.'
  };

  const demoSeeker = {
    ...(seekerId ? { _id: seekerId } : {}),
    name: 'Alex Rivera',
    email: 'seeker@careerconnect.com',
    password: hashedPassword,
    role: 'seeker',
    phone: '+1 (555) 234-5678',
    location: 'Austin, TX',
    title: 'Full-Stack Software Engineer',
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'TypeScript'],
    experience: '3 Years',
    bio: 'Passionate full-stack developer focused on building clean, scalable web applications and intuitive user interfaces.',
    savedJobs: []
  };

  let savedRecruiterId = recruiterId;
  let savedSeekerId = seekerId;

  if (isFallback()) {
    const db = getFallbackData();
    db.users.push(demoRecruiter, demoSeeker);
  } else {
    const r = await User.create(demoRecruiter);
    const s = await User.create(demoSeeker);
    savedRecruiterId = r._id.toString();
    savedSeekerId = s._id.toString();
  }

  const sampleJobs = [
    {
      title: 'Senior Frontend Developer',
      company: 'TechNova Solutions',
      companyLogo: 'T',
      location: 'San Francisco, CA (Hybrid)',
      category: 'Software Engineering',
      type: 'Full-Time',
      experience: '3-5 Years',
      salary: '$120,000 - $150,000',
      description: 'We are looking for a Senior Frontend Developer to lead the design and implementation of our flagship web dashboard. You will collaborate closely with product designers and backend engineers to deliver fast, accessible, and responsive interfaces.',
      requirements: [
        '3+ years of experience with modern JavaScript (ES6+), HTML5, and CSS3',
        'Strong proficiency in React or Vue.js and state management',
        'Experience with RESTful APIs and responsive design',
        'Familiarity with performance optimization and web accessibility'
      ],
      responsibilities: [
        'Architect and build reusable UI components',
        'Optimize application performance for maximum speed and scalability',
        'Mentor junior developers and conduct code reviews',
        'Collaborate with UX designers to translate wireframes into production code'
      ],
      skills: ['JavaScript', 'React', 'CSS3', 'TypeScript', 'REST API'],
      featured: true,
      recruiterId: savedRecruiterId,
      companyInfo: 'TechNova Solutions is a fast-growing SaaS company building cloud developer tools.'
    },
    {
      title: 'Backend Node.js Engineer',
      company: 'CloudScale Inc.',
      companyLogo: 'C',
      location: 'Remote',
      category: 'Software Engineering',
      type: 'Full-Time',
      experience: '2-4 Years',
      salary: '$110,000 - $135,000',
      description: 'Join our core platform team to build high-throughput APIs and microservices using Node.js, Express, and MongoDB.',
      requirements: [
        '2+ years of backend development with Node.js and Express',
        'Solid understanding of MongoDB, indexing, and data modeling',
        'Experience with JWT authentication and API security best practices'
      ],
      responsibilities: [
        'Design and maintain scalable RESTful APIs',
        'Write clean, testable, and well-documented server-side code',
        'Monitor and improve database query performance'
      ],
      skills: ['Node.js', 'Express.js', 'MongoDB', 'JWT', 'Docker'],
      featured: true,
      recruiterId: savedRecruiterId,
      companyInfo: 'CloudScale Inc. powers distributed data pipelines for enterprise teams.'
    },
    {
      title: 'UI/UX Product Designer',
      company: 'PixelCraft Studio',
      companyLogo: 'P',
      location: 'New York, NY',
      category: 'Design & Creative',
      type: 'Full-Time',
      experience: '2-5 Years',
      salary: '$95,000 - $125,000',
      description: 'PixelCraft Studio is seeking a creative UI/UX Designer to craft intuitive digital experiences for web and mobile applications.',
      requirements: [
        'Portfolio demonstrating strong UI/UX and visual design skills',
        'Proficiency in Figma, prototyping, and design systems',
        'Understanding of user research and usability testing'
      ],
      responsibilities: [
        'Create wireframes, user flows, and high-fidelity mockups',
        'Maintain and evolve our component design system',
        'Conduct user interviews and iterate based on feedback'
      ],
      skills: ['Figma', 'UI Design', 'UX Research', 'Prototyping', 'Design Systems'],
      featured: true,
      recruiterId: savedRecruiterId,
      companyInfo: 'PixelCraft Studio is a boutique digital product agency.'
    },
    {
      title: 'Data Analyst Intern',
      company: 'FinMetric Analytics',
      companyLogo: 'F',
      location: 'Chicago, IL',
      category: 'Data Science',
      type: 'Internship',
      experience: '0-1 Years',
      salary: '$28/hr',
      description: 'Great opportunity for students or recent graduates to gain hands-on experience in data analysis, SQL, and business intelligence.',
      requirements: [
        'Currently pursuing or recently completed a degree in CS, Statistics, or related field',
        'Basic knowledge of SQL, Python, or Excel',
        'Strong analytical and problem-solving mindset'
      ],
      responsibilities: [
        'Clean and analyze datasets to uncover business insights',
        'Build weekly dashboards and reports for stakeholders',
        'Assist senior analysts with data modeling tasks'
      ],
      skills: ['SQL', 'Python', 'Excel', 'Data Visualization'],
      featured: true,
      recruiterId: savedRecruiterId,
      companyInfo: 'FinMetric Analytics provides financial intelligence for modern startups.'
    },
    {
      title: 'Digital Marketing Specialist',
      company: 'GrowthWave Media',
      companyLogo: 'G',
      location: 'Austin, TX (Hybrid)',
      category: 'Marketing',
      type: 'Part-Time',
      experience: '1-3 Years',
      salary: '$45,000 - $60,000',
      description: 'Drive user acquisition and brand awareness through SEO, content marketing, and paid social campaigns.',
      requirements: [
        '1+ years of experience in digital marketing or SEO',
        'Familiarity with Google Analytics and campaign tracking',
        'Excellent written communication skills'
      ],
      responsibilities: [
        'Plan and execute multi-channel marketing campaigns',
        'Optimize landing pages for conversion and search rankings',
        'Track KPIs and present monthly growth reports'
      ],
      skills: ['SEO', 'Google Analytics', 'Content Marketing', 'Social Media'],
      featured: false,
      recruiterId: savedRecruiterId,
      companyInfo: 'GrowthWave Media helps B2B SaaS brands scale their organic reach.'
    },
    {
      title: 'DevOps & Cloud Engineer',
      company: 'SkyNetics',
      companyLogo: 'S',
      location: 'Seattle, WA',
      category: 'Cloud & DevOps',
      type: 'Full-Time',
      experience: '3-6 Years',
      salary: '$130,000 - $160,000',
      description: 'Automate CI/CD pipelines, manage Kubernetes clusters, and ensure 99.99% uptime across our cloud infrastructure.',
      requirements: [
        'Experience with AWS or GCP, Docker, and Kubernetes',
        'Strong scripting skills in Bash or Python',
        'Experience with Terraform and CI/CD tools'
      ],
      responsibilities: [
        'Maintain and scale cloud infrastructure using Infrastructure as Code',
        'Automate deployment pipelines and monitoring alerts',
        'Collaborate with engineering teams on security and reliability'
      ],
      skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD'],
      featured: false,
      recruiterId: savedRecruiterId,
      companyInfo: 'SkyNetics delivers enterprise cloud automation solutions.'
    },
    {
      title: 'Product Manager',
      company: 'TechNova Solutions',
      companyLogo: 'T',
      location: 'San Francisco, CA',
      category: 'Product Management',
      type: 'Full-Time',
      experience: '4+ Years',
      salary: '$135,000 - $165,000',
      description: 'Own the product roadmap for our developer productivity suite. Work with engineering, design, and customers to ship impactful features.',
      requirements: [
        '4+ years of product management experience in B2B SaaS',
        'Strong analytical skills and customer-centric mindset',
        'Ability to prioritize ruthlessly and communicate clearly'
      ],
      responsibilities: [
        'Define product vision, strategy, and quarterly roadmaps',
        'Write clear product specs and user stories',
        'Analyze product metrics and drive continuous improvement'
      ],
      skills: ['Product Strategy', 'Agile', 'User Research', 'Roadmapping'],
      featured: false,
      recruiterId: savedRecruiterId,
      companyInfo: 'TechNova Solutions is a fast-growing SaaS company building cloud developer tools.'
    },
    {
      title: 'Frontend Web Developer Intern',
      company: 'PixelCraft Studio',
      companyLogo: 'P',
      location: 'Remote',
      category: 'Software Engineering',
      type: 'Internship',
      experience: '0-1 Years',
      salary: '$25/hr',
      description: 'Work alongside senior engineers to build responsive websites and interactive UI components using HTML, CSS, and JavaScript.',
      requirements: [
        'Solid understanding of HTML, CSS, and vanilla JavaScript',
        'Eagerness to learn modern web frameworks and Git workflows',
        'Attention to visual detail'
      ],
      responsibilities: [
        'Implement responsive page layouts from Figma designs',
        'Fix UI bugs and improve cross-browser compatibility',
        'Participate in daily standups and code reviews'
      ],
      skills: ['HTML5', 'CSS3', 'JavaScript', 'Git'],
      featured: false,
      recruiterId: savedRecruiterId,
      companyInfo: 'PixelCraft Studio is a boutique digital product agency.'
    }
  ];

  if (isFallback()) {
    const db = getFallbackData();
    const createdJobs = sampleJobs.map(j => ({
      _id: crypto.randomUUID(),
      ...j,
      createdAt: new Date().toISOString()
    }));
    db.jobs.push(...createdJobs);
    // Add one sample application for the demo seeker
    db.applications.push({
      _id: crypto.randomUUID(),
      jobId: createdJobs[0]._id,
      seekerId: savedSeekerId,
      recruiterId: savedRecruiterId,
      status: 'Shortlisted',
      coverNote: 'Excited to bring my 3 years of React and frontend architecture experience to TechNova!',
      resumeUrl: '',
      resumeName: '',
      createdAt: new Date().toISOString()
    });
    saveFallback();
  } else {
    const createdJobs = await Job.insertMany(sampleJobs);
    await Application.create({
      jobId: createdJobs[0]._id.toString(),
      seekerId: savedSeekerId,
      recruiterId: savedRecruiterId,
      status: 'Shortlisted',
      coverNote: 'Excited to bring my 3 years of React and frontend architecture experience to TechNova!'
    });
  }

  console.log('Seeded CareerConnect sample data successfully.');
}

module.exports = { seedDatabase };
