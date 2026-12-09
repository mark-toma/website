---
layout: base.html
title: Blog
permalink: /blog/
description: Explore my [we]blog! Writing on topics that interest me.
---

# Blog

Writing on topics that interest me.

```shell
$ sudo journalctl -u blog.service
# See posts below...
```

## Posts

{% for post in collections.blog -%}
- [{{ post.data.created | htmlDateString }}] [{{ post.data.title }}]({{ post.url | url(site.basePath) }})
{% endfor %}

