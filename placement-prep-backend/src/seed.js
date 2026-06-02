require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const Company = require('./models/Company');
const Question = require('./models/Question');

const seedDB = async () => {
  try {
    // If not running from root, dotenv might not pick up the correct path, so provide fallback
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/placement_prep';
    await mongoose.connect(uri);
    console.log('MongoDB connected for seeding...');

    // Clear existing data to avoid duplicates
    await Company.deleteMany();
    await Question.deleteMany();

    const companies = [
      {
        name: 'Google',
        slug: 'google',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg',
        industry: 'product',
        difficulty: 'hard',
        experienceCount: 12,
        questionCount: 45
      },
      {
        name: 'Microsoft',
        slug: 'microsoft',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
        industry: 'product',
        difficulty: 'medium',
        experienceCount: 8,
        questionCount: 32
      },
      {
        name: 'TCS',
        slug: 'tcs',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Tata_Consultancy_Services_Logo.svg',
        industry: 'service',
        difficulty: 'easy',
        experienceCount: 45,
        questionCount: 120
      },
      {
        name: 'Amazon',
        slug: 'amazon',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg',
        industry: 'product',
        difficulty: 'hard',
        experienceCount: 15,
        questionCount: 65
      },
      {
        name: 'Goldman Sachs',
        slug: 'goldman-sachs',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/6/61/Goldman_Sachs.svg',
        industry: 'finance',
        difficulty: 'hard',
        experienceCount: 5,
        questionCount: 18
      },
      {
        name: 'Infosys',
        slug: 'infosys',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/9/95/Infosys_logo.svg',
        industry: 'service',
        difficulty: 'easy',
        experienceCount: 30,
        questionCount: 80
      },
      {
        name: 'Wipro',
        slug: 'wipro',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a0/Wipro_Primary_Logo_Color_RGB.svg',
        industry: 'service',
        difficulty: 'easy',
        experienceCount: 25,
        questionCount: 60
      },
      {
        name: 'Meta',
        slug: 'meta',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg',
        industry: 'product',
        difficulty: 'hard',
        experienceCount: 7,
        questionCount: 22
      },
      {
        name: 'Apple',
        slug: 'apple',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg',
        industry: 'product',
        difficulty: 'hard',
        experienceCount: 4,
        questionCount: 15
      },
      {
        name: 'Deloitte',
        slug: 'deloitte',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/56/Deloitte.svg',
        industry: 'consulting',
        difficulty: 'medium',
        experienceCount: 18,
        questionCount: 40
      },
      {
        name: 'JPMorgan Chase',
        slug: 'jpmorgan-chase',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/0/09/JPMorgan_Chase_Logo_2008_1.svg',
        industry: 'finance',
        difficulty: 'hard',
        experienceCount: 6,
        questionCount: 20
      },
      {
        name: 'Flipkart',
        slug: 'flipkart',
        logo: 'https://upload.wikimedia.org/wikipedia/en/7/7a/Flipkart_logo.svg',
        industry: 'product',
        difficulty: 'hard',
        experienceCount: 9,
        questionCount: 28
      }
    ];

    const createdCompanies = await Company.insertMany(companies);
    console.log('Companies seeded!');

    const questions = [
      {
        text: 'Binary Search: Implement Binary Search on a sorted array of integers. Return the index of target if found, otherwise return -1.',
        topic: 'dsa',
        difficulty: 'easy',
        companies: [createdCompanies[0]._id, createdCompanies[1]._id, createdCompanies[3]._id], // Google, Microsoft, Amazon
        frequency: 48
      }
    ];

    await Question.insertMany(questions);
    console.log('Questions seeded!');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedDB();
