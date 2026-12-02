---
layout: blog-post.html
title: Back to Basics with Static Websites
created: 2026-11-21
updated: 2026-12-02
permalink: /blog/back-to-basics-with-static-websites/
description: Exploring the resurgence of static site generation - why simplicity wins over complex CMSs, and how Eleventy powers modern performance-first web development.
---

## Boomerang Web Technology

Over the past 25+ years, my relationship with web technologies has finally come full-circle. As a teen in the
[Y2K](https://en.wikipedia.org/wiki/Y2K) era, I first experienced the wonder of controlling a computer's behavior by
teaching myself [HTML](https://en.wikipedia.org/wiki/HTML), [CSS](https://en.wikipedia.org/wiki/CSS), and a gentle
introduction to [JavaScript](https://en.wikipedia.org/wiki/JavaScript) (see also:
[ECMAScript](https://en.wikipedia.org/wiki/ECMAScript)). As of the writing of this article, I find myself returning to
static web content after many years of experimentation with more complicated technology.

### The right place to start

The combination of simplicity and utility when working directly with Hypertext Markup [Language] (HTML) makes this a
great place to start a journey into controlling computer behavior with data. As a young teen, I got my start reading and
transcribing lessons from [HTML for Dummies](https://www.amazon.com/dp/076450214X) which was likely purchased at [Media
Play](https://en.wikipedia.org/wiki/Media_Play). While HTML only provides a hypertext document with its structure and
semantics, I learned many lessons about expression of design intent that have stuck with me all these years. This
self-directed exploration even formed the initial foundation for discovering the concepts of sections and headings in
Microsoft Word ahead of my formal education and need to understand this technology.

Simple structured documents with default styling and behavior incrementally become more boring while the gap broadens
between desired output and ability to realize that intent. The next reasonable step to take is toward [Cascading]
Style Sheets (CSS) and JavaScript to visually lay out, style, and potentially modify the document. This enables
consistent header and footer styling, background imagery, the use of lists for navigation, interactive styling (e.g.  on
hover and/or click), and even dynamically styled scroll bars. These concepts further inform the inner workings and
power-user operations associated with creating high quality and maintainable Microsoft Word documents.

There were at least two playgrounds where I could apply the skills I was acquiring and put them to practice. I fondly
recall [GeoCities](https://en.wikipedia.org/wiki/GeoCities) for free webhosting and its popularity for enabling savvy
individuals to create on online presence. Kudos to the Internet Archive's [Wayback Machine](https://web.archive.org/)
for cataloging one of my band websites
[TheLstCause](https://web.archive.org/web/20090729081911/http://geocities.com/thelstcause/). And for better or worse, I
cannot seem to find any examples of former [MySpace](https://en.wikipedia.org/wiki/Myspace) pages where IYKYK JavaScript
personalizations were the norm.

Honorable mentions for creating web and other visual media content include some later experimentation with animations
powered by [Adobe Flash](https://en.wikipedia.org/wiki/Adobe_Flash) and small short-lived interactive applications using
[Java applet](https://en.wikipedia.org/wiki/Java_applet)s.

### Dynamic content and web automation

Eventually, website needs grow beyond what's possible with static content and client-side scripting. Various
enhancements drive the need for a back end running some application logic, a database, and any number of ad hoc
capabilities beyond what's available in the client's web browser. For example, a contact form with a back end handler to
submit the form contents to an email list. Better yet, storing those responses in a database for future retrieval and
processing. Providing interactive content to users by allowing anonymous comments to posts or leveling up to customizing
their environment with user accounts, profiles, and even administrative interfaces to manage a fully featured web
application.

My first exposure to dynamic web content was a [PHP](https://en.wikipedia.org/wiki/PHP) email contact form. The bug
instantly bit me as I searched for opportunities to sophisticate my web presence while attempting to simplify access
with myriad [content management systems (CMS)](https://en.wikipedia.org/wiki/Content_management_system). With varying
levels of control for the structure, behavior, performance, and appearance of the application, there were a few obvious
options that I cycled through. [Drupal](https://en.wikipedia.org/wiki/Drupal) was a bit too complicated offering full
control of the data model and views. [WordPress](https://en.wikipedia.org/wiki/WordPress) possibly too simple; Or maybe
the problem was between the chair and keyboard. For many years, I settled on Joomla for my [personal
website](https://web.archive.org/web/20160702164445/http://www.mark-toma.com/view/) (Wayback Machine circa 2016).

Joomla offers a good mix of modern responsive themes, a mature and relatively stable architecture and design, a user
content authoring and administrative web interface to simplify management, and a low enough barrier to dealing with all
this complexity that it was maintainable... at least initially. I could also do some pretty slick things with community
plugins without writing my own components. All I had to do was browse or search for some capability, install the plugin,
then configure the magic. One of my favorites was the [ReReplacer](https://regularlabs.com/rereplacer) (please excuse
the use of RegEx) which allowed me to mix in reusable snippets (e.g. for things like common links and alt text for
acronyms) by reference with some [assumed] unique string like `~REUSABLE_SNIPPET~`.

In this same period, I was also hard at work with side projects connecting existing solutions like Google Drive and
GMail (using Google [Apps Script API](https://developers.google.com/apps-script/api/reference/rest)) to web workflows
for local nonprofit organizations. It's amazing what you can do with a little ingenuity and strong user-guided
requirements for enhancing existing tools and a manual workflow with an automated system. In one case, we connected
Google Forms and Sheets to serve a volunteer interest form to the interested public which would subsequently mail form
responses as templated PDFs to a configurable list of recipients along with archiving all data in Drive.

Both of these application examples have their merits and potential flaws. My personal Joomla site provided copious
out-of-box functionality which exceeded minimum requirements but appeased my creativity and aspirations for producing
professional content. On the other hand, Google Apps Script API provides common office productivity functionality that
very closely matched an existing workflow. It was the right tool for the specific job, but potentially exposes risk with
respect to maintenance and dependence on external software.

### Free software isn't really free

What could possibly go wrong? Time and knowledge are two resources that I found were unpredictably variable in both
demand and supply with respect to keeping these systems alive. Every passing day, week, month, year, brings with it a
new set of changes to all layers of the software stack. In addition to these intrinsic changes to the existing solution,
there are growth and maturity goals for each platform. Both the stability of a software solution against the desire for
it to remain flexibile with respect to change are existential dilemmas in software development and operations.

It seemed like every month there would be a new security patch for Joomla. As the years go by, the plugins I initially
valued would fall out of support for required framework updates. Without warning, the minimum required PHP version on my
host would increment without a stable Joomla release to support it. Eventually content additions and edits would lead me
to desire some stylistic or theme modification which would lead me to some theme component incompatibility with a recent
framework update. The perceived extensibility of a fully-featured CMS slowly and surely rotted and decayed in my
experience to one that demanded increasingly more time and acquisition of new knowledge to reason about effectively.

What's the impact? Over time, my updates became smaller so as to reduce the surface for maintenance. As plugins fell out
of support, I would factor them back out and remove the dependency. When framework upgrades impact theme functionality,
I would do the research. Often I would need to spend hours over a weekend researching on forums and reading source code
to overcome obstacles with just keeping my bare bones site alive. And for some reason I kept holding on until now.

For completeness, let's just say that the Google Apps Script solution functioned without interruption to service for
many years until a new developer joined the organization and chose to rewrite it in PHP.

### The best of ~~both~~ all worlds?

As I slowly evolved my use of Joomla and other web applications to match my personal style, I realized something quite
interesting.

> I'm more of a "121 tabs in Notepad++" (true story, in corporate life) or "write it in the `README.md`" kind of a guy.

My Joomla blog posts tended to focus on plain text manuscript content with some minimal formatting and styling to
support inclusion of rich content like images sometimes. My portfolio and résumé kept getting shorter as
my experience grew. Managing diffs to this changing content is just easier with plain text and a proper versioning
system. And with all these simplifications, the site still took too long to load.

These changes brought me back to the drawing board in the last few years. If all I really need is a way to manage text
and possibly some data that is subsequently rendered as styled HTML, then why don't I use a system that provides exactly
that capability? This is where static site generators really shine. Just a bunch of
[Markdown](https://en.wikipedia.org/wiki/Markdown) and [JSON](https://en.wikipedia.org/wiki/JSON) files in
[Git](https://en.wikipedia.org/wiki/Git) combined with some custom JavaScript and some
[NodeJS](https://en.wikipedia.org/wiki/Node.js) dependencies are all that's needed to make a static website that's just
as reliable and fun to build as my first while affording build-time dynamic logic to enhance maintenance of the content
instead of sinking time and effort into maintaining software.

Some applications need to be dynamic. But most of mine will be replaced by static and/or generated static content over
time. My old [MediaWiki](https://www.mediawiki.org/wiki/MediaWiki) site is finally coming down and is being replaced by
[GitLab](https://about.gitlab.com/) pages on a self-hosted instance of GitLab CE. I will still host some web clients for
email and legacy applications that will take more time and effort to replace than to maintain. One such example is the
[Kanboard](https://kanboard.org/) application that I use with my partner to manage our bucket list of activities.

The performance benefits are real. From count and overall size of files to largest contentful paint (LCP), all metrics
improve significantly when moving from a simple Joomla site to this static site. These numbers represent performance
behind a CDN proxy _without_ active caching to characterize baseline performance.

| Metric        | Joomla       | Static  | Gain | Factors         |
| :---          | :---         | :---    | :--- | :---            |
| Files (count) | 30           | 5       | 6    | Dependencies    |
| Files (size)  | ≈1 MB        | <20 kB  | 50   | Fonts, images   |
| LCP           | 1.2 sec      | 0.3 sec | 4    | Styling, images |

And the simplicity of editing content as Markdown manuscripts versioned in Git greatly simplifies the process of
contributing content for an initiated software developer.

---

**tl;dr:** Static websites are the smart place to start and often times can be the right-size solution for long term and
*evolving needs. Dynamic behavior can be built into static site generation tooling to minimize manual effort.
*Performance for static sites compared to dynamic sites built on a CMS framework may be close to an order of magnitude
*better.
