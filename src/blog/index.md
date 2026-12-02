---
layout: base.html
title: Blog
permalink: /blog/
description: Mark's blog - Articles on static websites, web technologies, cloud infrastructure, and software engineering best practices.
---

# Blog

Writing on topics that interest me.

```shell
$ sudo journalctl -u blog.service
# See posts below...
```

## Posts

{% for post in collections.blog %}
[{{ post.data.created | htmlDateString }}] [{{ post.data.title }}]({{ post.url | url(site.basePath) }})
{% endfor %}

