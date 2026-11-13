import { PrismaClient, ProjectStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const CANCER_GALLERY = Array.from({ length: 10 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return `/assets/projects/CancerClassification/ProjetAFD_Final_(1)-${num}.png`;
});

const FAKE_NEWS_GALLERY = Array.from({ length: 21 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return `/assets/projects/FakeNewsCategory/fake_news_categorisation (2)-${num}.png`;
});

const SEED_PROJECTS = [
  {
    slug: 'yajoura',
    title: 'Yajoura — Advanced Project Management Platform',
    shortDescription: 'A robust Jira-inspired collaborative tool for enterprise task management with interactive Kanban boards.',
    description: 'A robust Jira-inspired collaborative tool for enterprise task management, featuring real-time interactive Kanban boards, sprint telemetry, time tracking, and customizable KPI analytics dashboards.',
    categoryName: 'Full-Stack Platform',
    categorySlug: 'full-stack',
    technologies: ['React', 'Node.js', 'Express', 'Prisma', 'PostgreSQL', 'Tailwind CSS', 'TanStack Query'],
    githubUrl: null,
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Interactive Kanban Dashboard & Sprint Management',
    coverImage: '/assets/Yajoura_AI.png',
    galleryImages: [],
    award: null,
    featured: true,
    displayOrder: 1,
  },
  {
    slug: 'oliverar',
    title: 'OliveRAR — Intelligent Olive Harvest Management System',
    shortDescription: 'An enterprise full-stack platform engineered with Agile Scrum methodologies for orchard logistics.',
    description: 'An enterprise full-stack platform engineered with Agile Scrum methodologies, uniting an Angular UI with a layered Spring Boot and MongoDB architecture to coordinate orchard scheduling, workforce assignment, yield telemetry, and automated operational notifications via n8n.',
    categoryName: 'Enterprise AgriTech',
    categorySlug: 'agritech',
    technologies: ['Spring Boot', 'Angular', 'MongoDB', 'n8n', 'Scrum', 'GitHub'],
    githubUrl: 'https://github.com/Rayen74/OliveRAR',
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Orchard Logistics & Yield Telemetry',
    coverImage: '/assets/OliveRAR.png',
    galleryImages: [],
    award: null,
    featured: true,
    displayOrder: 2,
  },
  {
    slug: 'registration-agent',
    title: 'Candidate Registration Automation Agent',
    shortDescription: 'End-to-end automation pipeline processing registrations, QR generation, and confirmation emails.',
    description: 'Candidate Registration Automation Agent — Hackathon Project (24h) — CS SYP HIZE, 3rd Place Apr 2026. Built an end-to-end automation pipeline in 24 hours that processes candidate registrations, deduplicates entries, generates personalized QR codes, and sends confirmation emails with zero manual intervention — placing 3rd among 10 teams at CS SYP HIZE.',
    categoryName: 'AI Workflow Automation',
    categorySlug: 'ai-automation',
    technologies: ['n8n', 'Google Sheets API', 'Gmail API', 'QR Generation'],
    githubUrl: null,
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Autonomous Event Registration & QR Generation Workflow',
    coverImage: '/assets/RegistrationAgent.png',
    galleryImages: [],
    award: '🏆 3rd Place · CS SYP HIZE Hackathon',
    featured: true,
    displayOrder: 3,
  },
  {
    slug: 'arsii',
    title: 'ARSII — Team Management Mobile App',
    shortDescription: 'High-performance mobile MVP built in 24 hours during AI Night Challenge hackathon.',
    description: 'A high-performance mobile MVP built in 24 hours during the AI Night Challenge hackathon. Backed by an Express.js and PostgreSQL REST API with Prisma ORM, enabling rapid sprint planning, task assignments, and instant team collaboration on iOS and Android.',
    categoryName: 'Mobile Application',
    categorySlug: 'mobile',
    technologies: ['React Native', 'TailwindCSS', 'Node.js', 'Express.js', 'PostgreSQL', 'Prisma ORM'],
    githubUrl: 'https://github.com/Rayen74/arsii-app',
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Cross-Platform Mobile Sprint Board & Task Hub',
    coverImage: '/assets/ARSII.png',
    galleryImages: [],
    award: 'AI Night Challenge 24h Hackathon',
    featured: true,
    displayOrder: 4,
  },
  {
    slug: 'jci-sakiet-ezzit',
    title: 'JCI Sakiet Ezzit Web Platform',
    shortDescription: 'A modern, responsive civic web presence with fluid micro-interactions and mobile ergonomics.',
    description: 'A modern, highly responsive web presence built for JCI Sakiet Ezzit. Highlights civic initiatives, leadership programs, and community summits with fluid micro-interactions and seamless mobile ergonomics.',
    categoryName: 'Community Web Platform',
    categorySlug: 'community-web',
    technologies: ['React', 'Tailwind CSS', 'Responsive Design', 'Netlify'],
    githubUrl: 'https://github.com/Rayen74/JCI_Sakiet_Ezzit_Official_Website',
    liveDemoUrl: 'https://jci-sakiet-ezzit-website.netlify.app',
    videoUrl: null,
    videoPoster: null,
    caption: 'Civic Platform & Youth Community Portal',
    coverImage: '/assets/JCI_AI.png',
    galleryImages: [],
    award: null,
    featured: true,
    displayOrder: 5,
  },
  {
    slug: 'cancer-classification',
    title: 'Cancer Classification via K-Means Clustering',
    shortDescription: 'Scientific GUI for clinical datasets, PCA dimension reduction, and clustering scatter plots.',
    description: 'A Python desktop scientific GUI application for ingesting clinical CSV datasets, performing Principal Component Analysis (PCA) dimension reduction, and executing K-Means and Hierarchical Clustering with real-time interactive scatter plots.',
    categoryName: 'Machine Learning & NLP',
    categorySlug: 'machine-learning',
    technologies: ['Python', 'Scikit-learn', 'Pandas', 'NumPy', 'Matplotlib'],
    githubUrl: 'https://github.com/Rayen74/Lung_Cancer_Classification',
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Clinical Dataset GUI & Clustering Scatter Plot',
    coverImage: '/assets/Cancer.png',
    galleryImages: CANCER_GALLERY,
    award: null,
    featured: false,
    displayOrder: 6,
  },
  {
    slug: 'fake-news',
    title: 'Fake News Categorisation System',
    shortDescription: 'Automated ML text classification distinguishing factual news from disinformation using NLP.',
    description: 'An automated machine learning text classification system distinguishing factual news from disinformation using NLP preprocessing, TF-IDF vectorization matrices, and extensive benchmark comparisons across multiple supervised classifiers.',
    categoryName: 'Machine Learning & NLP',
    categorySlug: 'machine-learning',
    technologies: ['Python', 'TF-IDF', 'Scikit-learn', 'Pandas'],
    githubUrl: 'https://github.com/Rayen74/Fake-News-Categorisation',
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Fake News Preprocessing & Model Evaluation Matrix',
    coverImage: '/assets/FakeNews.png',
    galleryImages: FAKE_NEWS_GALLERY,
    award: null,
    featured: false,
    displayOrder: 7,
  },
  {
    slug: 'tech-news-agent',
    title: 'Tech News AI',
    shortDescription: 'Evidence-first AI editorial pipeline that discovers tech news and verifies claims via ReAct agent.',
    description: 'Tech News AI — An evidence-first AI editorial pipeline that automatically discovers and deduplicates technology news, uses a ReAct agent to investigate and verify technical claims through web search, and applies deterministic scoring to produce reliable editorial recommendations.',
    categoryName: 'AI Workflow Automation',
    categorySlug: 'ai-automation',
    technologies: ['Python', 'Web Scraping', 'ReAct Agent', 'Web Search', 'BeautifulSoup', 'Automation'],
    githubUrl: 'https://github.com/Rayen74/tech-news-ai',
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Evidence-First AI Editorial Pipeline & Verification',
    coverImage: '/assets/TechNewsAgent.png',
    galleryImages: [],
    award: null,
    featured: false,
    displayOrder: 8,
  },
  {
    slug: 'pestgm-solar-dispatch',
    title: 'PESTGM 7.0 — Solar Power Forecasting & Grid Dispatch',
    shortDescription: 'Intelligent platform combining Deep Learning solar forecasts with Next.js grid dispatch telemetry.',
    description: "Plateforme intelligente développée lors du hackathon PESTGM 7.0 TechChallenge, combinant des modèles de Deep Learning pour la prévision de production d'énergie solaire photovoltaïque à travers les 24 gouvernorats de Tunisie, avec un dashboard interactif Next.js dédié au dispatch énergétique en temps réel et à la télémétrie de stockage sur batteries.",
    categoryName: 'Solar Power & Grid Dispatch',
    categorySlug: 'solar-dispatch',
    technologies: ['Next.js', 'Python', 'Scikit-learn', 'Deep Learning', 'REST API', 'Tailwind CSS'],
    githubUrl: 'https://github.com/Rayen74/PESTGM-7.0-TechChallenge',
    liveDemoUrl: null,
    videoUrl: null,
    videoPoster: null,
    caption: 'Prévision solaire Deep Learning (24 gouvernorats) & Télémétrie Dispatch / Batteries',
    coverImage: '/assets/PESTGM_Solar_Forecast.jpg',
    galleryImages: ['/assets/PESTGM_Solar_Forecast.jpg', '/assets/PESTGM_Grid_Dispatch.jpg'],
    award: 'Hackathon Project · PESTGM 7.0 TechChallenge',
    featured: true,
    displayOrder: 9,
  },
];

async function main() {
  console.log('--- Starting Database Seed ---');

  // 1. Seed Administrator
  const adminEmail = process.env.ADMIN_EMAIL || 'rayenchaaben0704@gmail.com';
  const adminPass = process.env.ADMIN_INITIAL_PASSWORD || 'ChangeMeDevPassword2026!';
  const passwordHash = await argon2.hash(adminPass, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  const admin = await prisma.admin.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      email: adminEmail,
      name: 'Rayen Chaaben',
      passwordHash,
    },
  });
  console.log(`[Seed] Admin initialized: ${admin.email}`);

  // 2. Seed Projects, Categories, and Technologies
  for (const item of SEED_PROJECTS) {
    // Upsert Category
    const category = await prisma.category.upsert({
      where: { slug: item.categorySlug },
      update: { name: item.categoryName },
      create: {
        name: item.categoryName,
        slug: item.categorySlug,
      },
    });

    // Upsert Project
    const project = await prisma.project.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        shortDescription: item.shortDescription,
        description: item.description,
        award: item.award,
        status: ProjectStatus.PUBLISHED,
        featured: item.featured,
        displayOrder: item.displayOrder,
        githubUrl: item.githubUrl,
        liveDemoUrl: item.liveDemoUrl,
        videoUrl: item.videoUrl,
        videoPoster: item.videoPoster,
        caption: item.caption,
        publishedAt: new Date(),
      },
      create: {
        slug: item.slug,
        title: item.title,
        shortDescription: item.shortDescription,
        description: item.description,
        award: item.award,
        status: ProjectStatus.PUBLISHED,
        featured: item.featured,
        displayOrder: item.displayOrder,
        githubUrl: item.githubUrl,
        liveDemoUrl: item.liveDemoUrl,
        videoUrl: item.videoUrl,
        videoPoster: item.videoPoster,
        caption: item.caption,
        publishedAt: new Date(),
      },
    });

    // Link Category
    await prisma.projectCategory.upsert({
      where: {
        projectId_categoryId: {
          projectId: project.id,
          categoryId: category.id,
        },
      },
      update: {},
      create: {
        projectId: project.id,
        categoryId: category.id,
      },
    });

    // Upsert Technologies & Link
    for (const techName of item.technologies) {
      const tech = await prisma.technology.upsert({
        where: { name: techName },
        update: {},
        create: { name: techName },
      });

      await prisma.projectTechnology.upsert({
        where: {
          projectId_technologyId: {
            projectId: project.id,
            technologyId: tech.id,
          },
        },
        update: {},
        create: {
          projectId: project.id,
          technologyId: tech.id,
        },
      });
    }

    console.log(`[Seed] Project '${project.slug}' synced.`);
  }

  console.log('--- Seed Completed Successfully ---');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

