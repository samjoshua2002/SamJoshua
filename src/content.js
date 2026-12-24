// Everything the site says about Sam's work. Facts come from Sam and the projects themselves.
export const contact = { email: 'samjoshuacs2002@gmail.com', github: 'https://github.com/samjoshua2002', links: [['Twitter', 'https://x.com/Jotunehits'], ['GitHub', 'https://github.com/samjoshua2002']] };
export const projects = {
  huefont: { name: 'HueFont', text: 'Shows the fonts, sizes, colours and logos used on any website.', points: ['Paste a link and see how the site is put together.', 'Pick exact colours out of any image, in HEX, RGB, HSL or CMYK.', 'Works as a browser extension too.'], built: 'TypeScript and Next.js', links: [['Try HueFont', 'https://huefont.in'], ['Code', 'https://github.com/samjoshua2002/HueFont']] },
  safegrey: { name: 'Safegrey', text: 'The website of a cybersecurity company. Its scanner checks any site’s security headers and lists what to fix first.', built: 'Next.js, Vercel and Linux', links: [['Visit Safegrey', 'https://safegrey.com']] },
  chatter: { name: 'Chatter AI', text: 'Answers Instagram messages for creators and businesses, and never lets a lead go cold.', points: ['Answers from your own brochures, price lists and FAQs.', 'Follows up when a conversation goes quiet.', 'Hands complaints to a real person.'], built: 'Next.js, Node.js, MongoDB, Redis, the Meta Graph API and Azure OpenAI', links: [['Code', 'https://github.com/samjoshua2002/instagram']] },
  hosting: { name: 'Hosting', text: 'A self-deploy assistant for your own Linux machines. Give it a project and it puts it online and keeps it running.', points: ['Push to GitHub and every matching project redeploys itself.', 'Ask it about your servers in plain words. It waits for your click before it changes anything.', 'Every 15 minutes it looks for crashed services, dropped database tunnels and full disks, and fixes them.'], built: 'Next.js 16, TypeScript, Bash, SSH, Docker and systemd', links: [['Code', 'https://github.com/samjoshua2002/hosting']] },
};
export const more = [['StemSplit', 'Splits a song into vocals, drums and bass.', 'https://github.com/samjoshua2002/StemSplit'], ['Trendix', 'An online shop with separate customer and admin sides.', 'https://trendix-seven.vercel.app']];
export const iit = ['Each department edits its own pages from a dashboard.', 'I write the reports, runbooks and guides their staff work from.', 'Every change is agreed with the department and the Computer Centre.'];
export const skills = [
  ['queen', 'Web', ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'PHP', 'Java', 'Spring Boot', 'Tailwind CSS'], 'The queen goes everywhere, and so does this.'],
  ['rook', 'Data', ['MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'SQL segmentation', 'Data validation'], 'Rooks hold the corners. Databases hold everything else.'],
  ['king', 'Servers', ['Linux', 'Apache', 'Docker', 'systemd', 'SSH', 'GitHub Actions', 'Vercel', 'Google Cloud'], 'Lose the king and the game is over. The same goes for the server.'],
  ['knight', 'Automation', ['Webhooks', 'REST APIs', 'OAuth', 'Meta Graph API', 'MCP', 'Azure OpenAI', 'Google CEL rules', 'Email APIs'], 'Knights jump over what is in the way.'],
  ['bishop', 'Campaigns', ['Lead capture forms', 'Campaign tracking', 'Lead management', 'Customer journeys', 'Automated follow-ups', 'Campaign testing'], 'Bishops work at long range.'],
];
