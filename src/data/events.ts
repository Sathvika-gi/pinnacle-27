import { CategoryInfo, SymposiumEvent } from '../types';
import { SYMPOSIUM_CONFIG } from '../config/symposium';

export const EVENT_CATEGORIES: CategoryInfo[] = [
  {
    id: 'technical',
    label: 'Technical',
    count: 10,
    summary: 'Coding, design, AI, cryptography and innovation contests that test problem-solving under time pressure.',
    overview:
      'The ten technical events test coding, UI design, AI prompting, cryptography, research and marketing skills. Nine are team events for 3 members and Brand Mayhem is a solo event.',
  },
  {
    id: 'playground',
    label: 'Playground',
    count: 3,
    summary: 'Team and individual sports: football, cricket and badminton.',
    overview:
      'Step out of the lab and onto the field. Playground events are about fitness, strategy and sportsmanship, with football, cricket and badminton on the schedule.',
  },
  {
    id: 'fiesta',
    label: 'Fiesta',
    count: 4,
    summary: 'Fun-filled contests of memory, debate, creativity and teamwork.',
    overview:
      "Fiesta is the lighter side of Pinnacle'27: creative, funny, fast-thinking and a little chaotic. These events reward imagination, confidence and teamwork as much as technical knowledge.",
  },
  {
    id: 'title',
    label: 'Title Event',
    count: 1,
    summary: "A multi-round technical contest to crown Mr/Ms Pinnacle'27.",
    overview: 'The Title Event crowns the face of the symposium.',
  },
  {
    id: 'online',
    label: 'Online',
    count: 4,
    summary: 'Gaming and creative contests you can join from anywhere.',
    overview:
      "Can't be on campus? Online events let you compete or create from wherever you are, with gaming tournaments and two creative contests open to all.",
  },
];

const urls = SYMPOSIUM_CONFIG.eventRegistrationUrls;

export const ALL_EVENTS: SymposiumEvent[] = [
  // A. TECHNICAL EVENTS (10)
  {
    id: 'promptverse',
    number: 1,
    name: 'PromptVerse',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'AI prompting challenge testing precision, creativity, and structured prompt engineering.',
    fullDescription:
      'PromptVerse is part of the ten technical events lineup at Pinnacle’27 testing AI prompting skills under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['promptverse'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'pixelcraft',
    number: 2,
    name: 'PixelCraft',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'UI design competition focused on interface craft, visual hierarchy, and usability.',
    fullDescription:
      'PixelCraft is part of the ten technical events lineup at Pinnacle’27 testing UI design skills under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['pixelcraft'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'algobidz',
    number: 3,
    name: 'AlgoBidz',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Algorithmic strategy and problem-solving contest combining logic with tactical bidding.',
    fullDescription:
      'AlgoBidz is part of the ten technical events lineup at Pinnacle’27 testing algorithmic thinking and problem-solving under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['algobidz'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'innovate-x',
    number: 4,
    name: 'Innovate X',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Innovation and prototype showcase for original ideas and practical engineering solutions.',
    fullDescription:
      'Innovate X is part of the ten technical events lineup at Pinnacle’27 testing innovation and solution building under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹200 per team',
    registrationUrl: urls['innovate-x'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'code-rewind',
    number: 5,
    name: 'Code Rewind',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Reverse-logic and coding challenge testing code comprehension and debugging speed.',
    fullDescription:
      'Code Rewind is part of the ten technical events lineup at Pinnacle’27 testing coding and analytical problem-solving under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['code-rewind'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'syntax-storm',
    number: 6,
    name: 'Syntax Storm',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'High-tempo programming contest testing speed, syntax mastery, and clean execution.',
    fullDescription:
      'Syntax Storm is part of the ten technical events lineup at Pinnacle’27 testing coding skills under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['syntax-storm'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'cipher-trail',
    number: 7,
    name: 'Cipher Trail',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Cryptography and clue-decoding trail built around ciphers, patterns, and deduction.',
    fullDescription:
      'Cipher Trail is part of the ten technical events lineup at Pinnacle’27 testing cryptography and logical deduction under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['cipher-trail'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'tech-thesis',
    number: 8,
    name: 'Tech Thesis',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Technical research and paper presentation event judged on depth and clarity.',
    fullDescription:
      'Tech Thesis is part of the ten technical events lineup at Pinnacle’27 testing research and technical presentation skills.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹200 per team',
    registrationUrl: urls['tech-thesis'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'crack-the-code',
    number: 9,
    name: 'Crack the Code',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Logical coding and problem-cracking sprint designed to challenge team accuracy.',
    fullDescription:
      'Crack the Code is part of the ten technical events lineup at Pinnacle’27 testing coding and problem-solving under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['crack-the-code'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'brand-mayhem',
    number: 10,
    name: 'Brand Mayhem',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Solo technical marketing challenge testing positioning, pitch clarity, and brand strategy.',
    fullDescription:
      'Brand Mayhem is the solo event in the ten technical events lineup at Pinnacle’27 testing technical marketing skills.',
    teamSizeLabel: '1 member (Solo)',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    registrationUrl: urls['brand-mayhem'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },

  // B. PLAYGROUND EVENTS (3)
  {
    id: 'goalstorm',
    name: 'GOALSTORM',
    subtitle: 'Football',
    category: 'playground',
    categoryLabel: 'Playground',
    shortDescription:
      'Team football match where squads of 7 players take on each other for the win.',
    fullDescription:
      'Goalstorm is a team football match where squads of 7 players take on each other for the win. Every match follows the rules of the game, and players are expected to show sportsmanship from the first whistle to the last. The match format and duration will be announced by the organizers before the event. The winning team is decided by overall performance and the goals scored.',
    teamSizeLabel: '7 members',
    minMembers: 7,
    maxMembers: 7,
    feeLabel: '₹350 per team',
    rules: [
      'Squads of 7 players compete per team.',
      'Every match follows the standard rules of football and expects sportsmanship throughout.',
      'Match format and duration will be announced by the organizers before the event.',
    ],
    evaluationCriteria: ['Overall team performance', 'Goals scored'],
    registrationUrl: urls['goalstorm'],
  },
  {
    id: 'boundary-x',
    name: 'BOUNDARY X',
    subtitle: 'Cricket',
    category: 'playground',
    categoryLabel: 'Playground',
    shortDescription:
      'Team cricket match in which teams of 8 players compete for the title.',
    fullDescription:
      "Boundary X is a team cricket match in which teams of 8 players compete for the title. Teams must follow the rules of the game and maintain fair play throughout the match. The format, number of overs and duration will be announced by the organizers. The winner is decided by the final score and the team's overall performance, so batting, bowling and fielding all count.",
    teamSizeLabel: '8 members',
    minMembers: 8,
    maxMembers: 8,
    feeLabel: '₹400 per team',
    rules: [
      'Teams consist of 8 players.',
      'Fair play and adherence to the rules of cricket are required throughout the match.',
      'Format, number of overs, and duration will be announced by the organizers.',
    ],
    evaluationCriteria: ['Final score', 'Overall performance across batting, bowling, and fielding'],
    registrationUrl: urls['boundary-x'],
  },
  {
    id: 'smash-sphere',
    name: 'SMASH SPHERE',
    subtitle: 'Badminton',
    category: 'playground',
    categoryLabel: 'Playground',
    shortDescription:
      'Badminton competition open for both Singles (1 player) and Doubles (2 players).',
    fullDescription:
      'Smash Sphere is a badminton competition where participants play against each other under the standard rules of badminton. You can enter alone for singles or with a partner for doubles. The match format and scoring system will be announced by the organisers before the event. Participants are judged on their gameplay and performance, and winners are selected on match results.',
    teamSizeLabel: '1 (Singles) / 2 (Doubles)',
    minMembers: 1,
    maxMembers: 2,
    feeLabel: '₹100 per person (Singles) / ₹50 per person (Doubles)',
    hasFormatChoice: true,
    rules: [
      'Enter individually for Singles or with a partner for Doubles.',
      'Matches follow the standard rules of badminton.',
      'Match format and scoring system will be announced by the organisers before the event.',
    ],
    evaluationCriteria: ['Gameplay and performance', 'Official match results'],
    registrationUrl: urls['smash-sphere'],
  },

  // C. FIESTA EVENTS (4)
  {
    id: 'chroma-quest',
    name: 'CHROMA QUEST',
    category: 'fiesta',
    categoryLabel: 'Fiesta',
    shortDescription:
      'Turn a green-screen setup into an entertaining or creative visual story on screen.',
    fullDescription:
      'Chroma Quest hands participants a green-screen setup and asks them to turn it into an entertaining or creative visual scene. You choose the backgrounds, effects and performance that bring your idea to life. The event is about telling a story on screen with a clever use of the green-screen concept. Participants are evaluated on creativity, coordination, presentation and how effectively they use the green screen.',
    teamSizeLabel: '1 member',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    evaluationCriteria: [
      'Creativity',
      'Coordination',
      'Presentation',
      'Effective use of the green screen',
    ],
    registrationUrl: urls['chroma-quest'],
  },
  {
    id: 'tech-talkdown',
    name: 'TECH TALKDOWN',
    category: 'fiesta',
    categoryLabel: 'Fiesta',
    shortDescription:
      'Technical debate where speakers defend viewpoints with logic, examples, and composure.',
    fullDescription:
      'Tech Talkdown is a technical debate in which participants receive technology-related topics and must discuss and defend their viewpoints. Speakers present logical arguments, back them with relevant examples and respond to the opposing side. Staying calm and persuasive under pressure is the key to winning. Judges evaluate technical knowledge, critical thinking, communication skills, confidence and the strength of the arguments.',
    teamSizeLabel: '1 member',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    evaluationCriteria: [
      'Technical knowledge',
      'Critical thinking',
      'Communication skills',
      'Confidence',
      'Strength of arguments',
    ],
    registrationUrl: urls['tech-talkdown'],
  },
  {
    id: 'mindcache',
    name: 'MINDCACHE',
    category: 'fiesta',
    categoryLabel: 'Fiesta',
    shortDescription:
      'Memory challenge inspired by computer memory and data storage under strict time limits.',
    fullDescription:
      'MindCache is a memory challenge inspired by computer memory and data storage. Teams observe, memorise and recall sets of objects, images and sequences within strict time limits. They must spot missing elements, detect changes and rebuild information from partial clues. Rounds get harder with unexpected distractions and changes. Teams are evaluated on memory retention, concentration, observation skills, accuracy and quick thinking.',
    teamSizeLabel: '3 members',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    evaluationCriteria: [
      'Memory retention',
      'Concentration & observation skills',
      'Accuracy',
      'Quick thinking',
    ],
    registrationUrl: urls['mindcache'],
  },
  {
    id: 'ctrl-alt-chaos',
    name: 'CTRL+ALT+CHAOS',
    category: 'fiesta',
    categoryLabel: 'Fiesta',
    shortDescription:
      'Physical and logical challenges with unexpected rule changes and shifting instructions.',
    fullDescription:
      'Ctrl+Alt+Chaos puts teams through physical and logical challenges while the rules keep changing. Expect unexpected rule changes, conflicting instructions and misleading commands that test whether your team can keep its head. Teams must overcome these system disruptions through quick thinking and strong teamwork. Evaluation is based on adaptability, logical reasoning and decision-making.',
    teamSizeLabel: '3 members',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    evaluationCriteria: ['Adaptability', 'Logical reasoning', 'Decision-making'],
    registrationUrl: urls['ctrl-alt-chaos'],
  },

  // D. TITLE EVENT (1)
  {
    id: 'mr-ms-pinnacle',
    name: "MR/MS PINNACLE'27",
    subtitle: 'Technical',
    category: 'title',
    categoryLabel: 'Title Event',
    shortDescription:
      "Multi-round flagship technical competition crowning Mr and Ms Pinnacle'27.",
    fullDescription:
      "The Title Event crowns the face of the symposium.\n\nMr/Ms Pinnacle'27 is a multi-round technical competition that tests knowledge, logic, problem-solving and programming skills. Participants move through successive rounds, and each one raises the difficulty. Only those who stay accurate, creative and organised under time pressure reach the final. Evaluation covers accuracy, technical understanding, creativity, time management and overall performance. The winners carry the title of Mr and Ms Pinnacle'27.",
    teamSizeLabel: '1 member',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹100 per person',
    evaluationCriteria: [
      'Accuracy',
      'Technical understanding',
      'Creativity',
      'Time management',
      'Overall performance',
    ],
    registrationUrl: urls['mr-ms-pinnacle'],
  },

  // E. ONLINE EVENTS (4)
  {
    id: 'drop-zone',
    name: 'DROP ZONE',
    subtitle: 'BGMI',
    category: 'online',
    categoryLabel: 'Online',
    shortDescription:
      'Online Battlegrounds Mobile India (BGMI) squad tournament judged on match performance and points.',
    fullDescription:
      'Drop Zone is an online Battlegrounds Mobile India (BGMI) tournament where players compete against each other for the top spot. Teams register in the format specified by the organisers, and matches are played online. Players join the designated room using the room ID and password provided. Fair play is expected, and hacks, cheats or any unfair practices are strictly prohibited. Winners are decided on overall match performance and points earned.',
    teamSizeLabel: '4 members',
    minMembers: 4,
    maxMembers: 4,
    feeLabel: '₹200 per team',
    requiresInGameId: true,
    rules: [
      'Matches are played online; join the designated room via the provided Room ID and password.',
      'Fair play is mandatory; hacks, cheats, or unfair practices result in immediate disqualification.',
    ],
    evaluationCriteria: ['Overall match performance', 'Total points earned'],
    registrationUrl: urls['drop-zone'],
  },
  {
    id: 'snapstory',
    name: 'SNAPSTORY',
    category: 'online',
    categoryLabel: 'Online',
    shortDescription:
      'Online photography contest judged on originality, composition, and theme relevance.',
    fullDescription:
      'SnapStory is a photography contest in which participants capture and submit creative photographs on a theme announced by the organisers. Photographs must be original and must not contain copyrighted or previously submitted content. Entries are evaluated on creativity, originality, composition, visual appeal and relevance to the theme. Photographs must be submitted in the specified format before the deadline.',
    teamSizeLabel: '1 member',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    rules: [
      'Photographs must be original and must not contain copyrighted or previously submitted content.',
      'Entries must be submitted in the specified format before the deadline.',
    ],
    evaluationCriteria: [
      'Creativity & originality',
      'Composition & visual appeal',
      'Relevance to the theme',
    ],
    registrationUrl: urls['snapstory'],
  },
  {
    id: 'reel-rush',
    name: 'REEL RUSH',
    category: 'online',
    categoryLabel: 'Online',
    shortDescription:
      'Short-form video creation contest showcasing editing, transitions, and visual storytelling.',
    fullDescription:
      'Reel Rush asks participants to create and submit an engaging short video on a theme announced by the organisers. Reels must be original, creative and relevant to the theme. You can use editing techniques, transitions, music and visual effects to make your video stand out. Entries are evaluated on creativity, originality, editing, presentation and relevance to the theme, and must be submitted in the specified format before the deadline.',
    teamSizeLabel: '1 member',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    rules: [
      'Reels must be original, creative, and aligned with the announced theme.',
      'Submit in the specified format before the deadline.',
    ],
    evaluationCriteria: [
      'Creativity & originality',
      'Editing & presentation',
      'Relevance to the theme',
    ],
    registrationUrl: urls['reel-rush'],
  },
  {
    id: 'blaze-battle-ground',
    name: 'BLAZE BATTLE GROUND',
    subtitle: 'Free Fire',
    category: 'online',
    categoryLabel: 'Online',
    shortDescription:
      'Online Free Fire squad tournament where teams battle for top overall points.',
    fullDescription:
      'Blaze Battle Ground is an online Free Fire tournament where players compete against each other. Teams register in the format specified by the organisers, and matches are played online. Players join the designated room using the room ID and password provided. Fair play is required throughout, and hacks or unfair gameplay methods are strictly prohibited. Winners are decided on match performance and overall points.',
    teamSizeLabel: '4 members',
    minMembers: 4,
    maxMembers: 4,
    feeLabel: '₹200 per team',
    requiresInGameId: true,
    rules: [
      'Matches are played online; join using the provided Room ID and password.',
      'Fair play is required throughout; hacks or unfair gameplay methods are strictly prohibited.',
    ],
    evaluationCriteria: ['Match performance', 'Overall points'],
    registrationUrl: urls['blaze-battle-ground'],
  },
];
