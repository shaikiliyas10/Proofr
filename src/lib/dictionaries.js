// Lookup tables used to read a CV and to compare it with founders.
// Plain data on purpose: easy to review, easy to extend, no model needed.

// Canonical name -> aliases people actually write on CVs.
// `family` lets us award a smaller "fellow IITian" bonus across campuses.
export const INSTITUTIONS = [
  { name: 'IIT Bombay', family: 'IIT', aliases: ['iit bombay', 'iitb', 'iit-b', 'indian institute of technology bombay', 'iit powai'] },
  { name: 'IIT Delhi', family: 'IIT', aliases: ['iit delhi', 'iitd', 'iit-d', 'indian institute of technology delhi'] },
  { name: 'IIT Madras', family: 'IIT', aliases: ['iit madras', 'iitm', 'iit-m', 'indian institute of technology madras'] },
  { name: 'IIT Kanpur', family: 'IIT', aliases: ['iit kanpur', 'iitk', 'iit-k', 'indian institute of technology kanpur'] },
  { name: 'IIT Kharagpur', family: 'IIT', aliases: ['iit kharagpur', 'iit kgp', 'iitkgp', 'indian institute of technology kharagpur'] },
  { name: 'IIT Roorkee', family: 'IIT', aliases: ['iit roorkee', 'iitr', 'indian institute of technology roorkee'] },
  { name: 'IIT Guwahati', family: 'IIT', aliases: ['iit guwahati', 'iitg', 'indian institute of technology guwahati'] },
  { name: 'IIT Hyderabad', family: 'IIT', aliases: ['iit hyderabad', 'iith', 'indian institute of technology hyderabad'] },
  { name: 'IIT BHU', family: 'IIT', aliases: ['iit bhu', 'iit (bhu)', 'iit varanasi', 'indian institute of technology (bhu)'] },
  { name: 'IIT Bhubaneswar', family: 'IIT', aliases: ['iit bhubaneswar', 'indian institute of technology bhubaneswar'] },
  { name: 'IIT Dhanbad', family: 'IIT', aliases: ['iit dhanbad', 'iit (ism)', 'ism dhanbad'] },
  { name: 'BITS Pilani', family: 'BITS', aliases: ['bits pilani', 'bits goa', 'bits hyderabad', 'birla institute of technology and science', 'bits, pilani'] },
  { name: 'IIIT Hyderabad', family: 'IIIT', aliases: ['iiit hyderabad', 'iiit-h', 'iiith', 'international institute of information technology hyderabad'] },
  { name: 'IIIT Delhi', family: 'IIIT', aliases: ['iiit delhi', 'iiit-d', 'iiitd', 'indraprastha institute of information technology'] },
  { name: 'IIIT Bangalore', family: 'IIIT', aliases: ['iiit bangalore', 'iiit-b', 'iiitb'] },
  { name: 'NIT Trichy', family: 'NIT', aliases: ['nit trichy', 'nit tiruchirappalli', 'nitt'] },
  { name: 'NIT Surathkal', family: 'NIT', aliases: ['nit surathkal', 'nitk', 'nit karnataka'] },
  { name: 'NIT Warangal', family: 'NIT', aliases: ['nit warangal', 'nitw'] },
  { name: 'NIT Calicut', family: 'NIT', aliases: ['nit calicut', 'nitc'] },
  { name: 'NIT Rourkela', family: 'NIT', aliases: ['nit rourkela', 'nitr'] },
  { name: 'IIM Ahmedabad', family: 'IIM', aliases: ['iim ahmedabad', 'iima', 'iim-a', 'indian institute of management ahmedabad'] },
  { name: 'IIM Bangalore', family: 'IIM', aliases: ['iim bangalore', 'iimb', 'iim-b'] },
  { name: 'IIM Calcutta', family: 'IIM', aliases: ['iim calcutta', 'iimc', 'iim-c'] },
  { name: 'IIM Lucknow', family: 'IIM', aliases: ['iim lucknow', 'iiml'] },
  { name: 'ISB', family: 'ISB', aliases: ['indian school of business', 'isb hyderabad'] },
  { name: 'NMIMS', family: '', aliases: ['nmims', 'narsee monjee', 'mukesh patel school'] },
  { name: 'Delhi Technological University', family: '', aliases: ['delhi technological university', 'dtu', 'delhi college of engineering', 'dce'] },
  { name: 'NSUT', family: '', aliases: ['nsut', 'netaji subhas', 'nsit'] },
  { name: 'VIT', family: '', aliases: ['vit vellore', 'vellore institute of technology', 'vit university'] },
  { name: 'Manipal Institute of Technology', family: '', aliases: ['manipal institute of technology', 'manipal university', 'mit manipal'] },
  { name: 'PES University', family: '', aliases: ['pes university', 'pesu', 'pes institute of technology', 'pesit'] },
  { name: 'RV College of Engineering', family: '', aliases: ['rv college', 'rvce', 'r.v. college'] },
  { name: 'Anna University', family: '', aliases: ['anna university', 'ceg guindy', 'college of engineering guindy'] },
  { name: 'Jadavpur University', family: '', aliases: ['jadavpur university', 'jadavpur'] },
  { name: 'Delhi University', family: 'DU', aliases: ['delhi university', 'university of delhi'] },
  { name: 'SRCC', family: 'DU', aliases: ['srcc', 'shri ram college of commerce'] },
  { name: "St. Stephen's College", family: 'DU', aliases: ["st. stephen's", 'st stephens college', 'st. stephens'] },
  { name: 'Wilson College Mumbai', family: '', aliases: ['wilson college'] },
  { name: 'AIIMS Delhi', family: '', aliases: ['aiims', 'all india institute of medical sciences'] },
  { name: 'Stanford University', family: '', aliases: ['stanford'] },
  { name: 'MIT', family: '', aliases: ['massachusetts institute of technology'] },
  { name: 'Carnegie Mellon University', family: '', aliases: ['carnegie mellon', 'cmu'] },
  { name: 'UC Berkeley', family: '', aliases: ['uc berkeley', 'berkeley', 'university of california, berkeley'] },
  { name: 'Harvard Business School', family: '', aliases: ['harvard business school', 'hbs'] },
  { name: 'ETH Zurich', family: '', aliases: ['eth zurich', 'eth zürich'] },
  { name: 'Nanyang Technological University', family: '', aliases: ['nanyang technological', 'ntu singapore'] },
]

// Companies a CV is likely to mention and founders' past employers.
export const COMPANIES = [
  ['Google', ['google', 'alphabet', 'google deepmind']], ['Microsoft', ['microsoft']], ['Microsoft Research', ['microsoft research', 'msr india']],
  ['Amazon', ['amazon', 'aws']], ['Meta', ['meta', 'facebook']], ['Apple', ['apple inc', 'apple']], ['Adobe', ['adobe']], ['Oracle', ['oracle']],
  ['IBM Research', ['ibm research']], ['IBM', ['ibm']], ['Intel', ['intel']], ['Nvidia', ['nvidia']], ['Qualcomm', ['qualcomm']], ['Samsung', ['samsung']],
  ['Cisco', ['cisco']], ['Yahoo', ['yahoo']], ['Uber', ['uber']], ['Rubrik', ['rubrik']], ['Xilinx', ['xilinx', 'amd xilinx']], ['Indeed', ['indeed']],
  ['Flipkart', ['flipkart']], ['Myntra', ['myntra']], ['Paytm', ['paytm']], ['PhonePe', ['phonepe']], ['Swiggy', ['swiggy']], ['Zomato', ['zomato']],
  ['Ola', ['ola cabs', 'ani technologies']], ['Grofers', ['grofers', 'blinkit']], ['Hike', ['hike messenger']], ['Razorpay', ['razorpay']], ['CRED', ['cred']],
  ['Freshworks', ['freshworks', 'freshdesk']], ['Zoho', ['zoho']], ['InMobi', ['inmobi']], ['JioSaavn', ['jiosaavn', 'saavn']], ['Tracxn', ['tracxn']],
  ['Ather Energy', ['ather energy', 'ather']], ['ISRO', ['isro', 'vikram sarabhai space centre', 'vssc']], ['UIDAI', ['uidai', 'aadhaar']],
  ['Goldman Sachs', ['goldman sachs']], ['Nomura', ['nomura']], ['Credit Suisse', ['credit suisse']], ['JPMorgan', ['jp morgan', 'jpmorgan', 'j.p. morgan']],
  ['Morgan Stanley', ['morgan stanley']], ['WorldQuant', ['worldquant']], ['American Express', ['american express', 'amex']], ['PayU', ['payu']],
  ['McKinsey', ['mckinsey']], ['BCG', ['boston consulting group', 'bcg']], ['Bain', ['bain & company', 'bain and company']], ['ZS Associates', ['zs associates']],
  ['Deloitte', ['deloitte']], ['Accenture', ['accenture']], ['Infosys', ['infosys']], ['TCS', ['tata consultancy services', 'tcs']], ['Wipro', ['wipro']],
  ['Genpact', ['genpact']], ['Schlumberger', ['schlumberger', 'slb']], ['Unilever', ['hindustan unilever', 'unilever', 'hul']], ['ITC', ['itc limited']],
  ['Directi', ['directi']], ['Walmart Global Tech', ['walmart labs', 'walmart global tech']], ['Atlassian', ['atlassian']], ['Postman', ['postman']],
  ['BrowserStack', ['browserstack']], ['Zerodha', ['zerodha']], ['Groww', ['groww']], ['Meesho', ['meesho']], ['Urban Company', ['urban company', 'urbanclap']],
]

// Skill -> the startup tags/sectors it is relevant to.
export const SKILLS = {
  python: ['ai', 'data', 'devtools', 'infra', 'ml'], java: ['b2b', 'payments', 'banking', 'saas'], javascript: ['saas', 'consumer', 'devtools'],
  typescript: ['saas', 'devtools', 'consumer'], react: ['saas', 'consumer', 'devtools', 'design'], 'node.js': ['saas', 'apis', 'devtools'],
  golang: ['infra', 'devtools', 'payments'], rust: ['infra', 'devtools', 'payments'], 'c++': ['deeptech', 'hardware', 'space'],
  kotlin: ['consumer'], swift: ['consumer'], flutter: ['consumer'], android: ['consumer', 'bharat'], ios: ['consumer'], haskell: ['functional programming', 'payments'],
  sql: ['data', 'saas'], postgresql: ['data', 'devtools', 'graphql'], graphql: ['graphql', 'apis', 'devtools'], 'rest apis': ['apis', 'devtools', 'b2b'],
  docker: ['infra', 'devtools', 'mlops'], kubernetes: ['infra', 'kubernetes', 'mlops', 'cloud'], aws: ['cloud', 'infra'], gcp: ['cloud', 'infra'],
  'machine learning': ['ai', 'ml', 'mlops'], 'deep learning': ['ai', 'ml'], pytorch: ['ai', 'ml', 'llm'], tensorflow: ['ai', 'ml'], nlp: ['ai', 'llm', 'speech', 'indic'],
  llms: ['ai', 'llm', 'agents'], 'computer vision': ['ai', 'earth observation', 'ml'], 'speech recognition': ['speech', 'ai'], 'data analysis': ['data', 'investing'],
  'data engineering': ['data', 'infra'], spark: ['data'], 'product management': ['saas', 'consumer'], figma: ['design', 'consumer', 'brand'],
  'ui/ux': ['design', 'consumer', 'saas'], 'growth marketing': ['consumer', 'd2c', 'marketplace'], marketing: ['consumer', 'd2c', 'brand'], sales: ['saas', 'b2b', 'enterprise'],
  'financial modelling': ['investing', 'banking', 'payments'], 'embedded systems': ['hardware', 'ev', 'space'], matlab: ['hardware', 'deeptech', 'space'],
  solidworks: ['hardware', 'space', 'manufacturing'], cad: ['hardware', 'manufacturing', 'ev'], 'power electronics': ['ev', 'energy', 'hardware'],
  'supply chain': ['supply chain', 'logistics', 'ops'], operations: ['ops', 'logistics', 'commerce'], security: ['security'], 'system design': ['infra', 'scale'],
}

export const INTERESTS = [
  'chess', 'cricket', 'football', 'hockey', 'badminton', 'basketball', 'tennis', 'running', 'marathons', 'triathlons', 'cycling', 'trekking', 'hiking',
  'fitness', 'yoga', 'music', 'guitar', 'singing', 'photography', 'travel', 'gaming', 'anime', 'movies', 'reading', 'writing', 'poetry', 'storytelling',
  'robotics', 'hackathons', 'quizzing', 'debating', 'public speaking', 'investing', 'stock markets', 'trading', 'open source', 'open-source ai',
  'competitive programming', 'physics olympiad', 'teaching', 'volunteering', 'climate', 'rockets', 'hyperloop', 'philosophy', 'podcasting', 'design',
]

// City -> state, so "both from Karnataka" can count when the city differs.
export const CITY_STATE = {
  mumbai: 'Maharashtra', pune: 'Maharashtra', nagpur: 'Maharashtra', bengaluru: 'Karnataka', bangalore: 'Karnataka', mangaluru: 'Karnataka', mangalore: 'Karnataka',
  mysuru: 'Karnataka', mysore: 'Karnataka', chennai: 'Tamil Nadu', coimbatore: 'Tamil Nadu', madurai: 'Tamil Nadu', hyderabad: 'Telangana', warangal: 'Telangana',
  telangana: 'Telangana', visakhapatnam: 'Andhra Pradesh', vijayawada: 'Andhra Pradesh', kolkata: 'West Bengal', calcutta: 'West Bengal',
  'new delhi': 'Delhi', delhi: 'Delhi', gurugram: 'Haryana', gurgaon: 'Haryana', noida: 'Uttar Pradesh', lucknow: 'Uttar Pradesh', kanpur: 'Uttar Pradesh',
  basti: 'Uttar Pradesh', varanasi: 'Uttar Pradesh', jaipur: 'Rajasthan', jodhpur: 'Rajasthan', udaipur: 'Rajasthan', rajasthan: 'Rajasthan', ahmedabad: 'Gujarat',
  surat: 'Gujarat', vadodara: 'Gujarat', chandigarh: 'Chandigarh', ludhiana: 'Punjab', amritsar: 'Punjab', bhopal: 'Madhya Pradesh', indore: 'Madhya Pradesh',
  patna: 'Bihar', ranchi: 'Jharkhand', bhubaneswar: 'Odisha', odisha: 'Odisha', guwahati: 'Assam', kochi: 'Kerala', thiruvananthapuram: 'Kerala', goa: 'Goa',
}

export const SECTORS = ['Fintech', 'AI', 'Developer tools', 'SaaS', 'Data / SaaS', 'Consumer', 'Edtech', 'Healthtech', 'Deeptech', 'Climate / hardware', 'Adtech']
