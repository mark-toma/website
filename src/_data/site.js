export default {
  siteTitle: "mark-toma",
  siteTitleSuffix: "[szewski].com",
  baseDomain: process.env.SITE_DOMAIN || "mark-toma.com",
  subdomain: process.env.SITE_SUBDOMAIN || "",
  get siteDomain() {
    return this.subdomain ? `${this.subdomain}.${this.baseDomain}` : this.baseDomain;
  },
  author: "Mark Tomaszewski",
  email: "mark@mark-toma.com",
  description: "Mark Tomaszewski's personal website and blog. Software engineer exploring static websites, web technologies, and cloud infrastructure.",
  currentYear: new Date().getFullYear(),
  basePath: process.env.BASE_PATH || "/",
  socialLinks: [
    {
      name: "Email",
      icon: "mail",
      url: "mailto:mark@mark-toma.com"
    },
    {
      name: "LinkedIn",
      icon: "linkedin",
      url: "https://www.linkedin.com/in/mark-tomaszewski/"
    },
    {
      name: "GitHub",
      icon: "github",
      url: "https://github.com/mark-toma"
    },
    {
      name: "YouTube",
      icon: "youtube",
      url: "https://www.youtube.com/@mark-toma/videos"
    }
  ]
};
