// Boshlang'ich (bo'sh) tuzilma. Barcha ma'lumotlar admin paneldan kiritiladi.
export function buildDefaults() {
  return {
    site: {
      author: "F. Jabborov",
      position: "Bosh mutaxassis",
      portalName: "fjabborov.uz",
      headerLine1: "",
      headerLine2: "",
      welcome: "Xush kelibsiz!",
      district: "",
      year: "2026/2027",
      motto: "Ta'lim sifati – kelajak kafolati",
      about: "",
      photo: "",
      liveLabel: "",
      liveUrl: "",
      regionDistrict: "",
      weatherPlace: "",
      weatherLat: "",
      weatherLon: "",
      resultsUrl: "",
      contacts: { telegram: "", telegramChannel: "", instagram: "", facebook: "", youtube: "", phone: "", email: "" }
    },
    home: {
      heroCards: [],
      banner: { eyebrow: "", title: "", subtitle: "", number: "", numberLabel: "", badge: "", link: "" },
      promos: [],
      categories: [],
      quickServices: [],
      features: [],
      stats: { title: "", text: "", chips: [], tiles: [] },
      popular: [],
      about: { title: "", lead: "", text: "", directions: [] },
      menu: [],
      footerLinks: []
    },
    news: [],
    newAssessment: { stats: [], cards: [] },
    directions: [],
    official: { source: "", olympiads: [], contests: [] },
    winners: [],
    schedule: { title: "", period: "", rule: "", items: [] },
    university: { cards: [], admissions: [], types: [] },
    chsb: { intro: "", stats: [], schedule: [], schools: [] },
    quarter: { excellent: 0, good: 0, graded: 0, mastery: 0, failed: 0, schools: [] },
    accreditation: { intro: "", orgs: [], experts: [] }
  };
}
