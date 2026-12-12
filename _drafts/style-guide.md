---
title: "Style guide for posts"
date: 2026-12-11
subtitle: "Every feature of the post layout in one place"
description: "A reference post showing footnotes, figures, quotes, code and maths. Drafts are not published."
image: /images/posts/vbn-datasets/speedplus.png
---

This draft shows what a post can contain. Preview it locally with `jekyll serve --drafts`; GitHub Pages never publishes the `_drafts` folder. Footnotes are ordinary markdown footnotes.[^how] On a wide screen they appear in the right margin next to the line that references them, on a tablet they appear when you hover over the number, and on a phone they open below the line when you tap the number.[^modes]

The contents on the left are built from the `##` and `###` headings. Set `toc: false` in the front matter to hide them.

## Text

Body text is set in Palatino, the fallback LessWrong uses when Warnock Pro is not available; titles and headings use ET Book. Links look like [this link](https://example.com), *emphasis* like this, and **strong text** like this.[^fonts]

> A quote is set in italics with a thin rule on the left, as on darioamodei.com. It can span several lines and keeps the reading rhythm of the body text.

A horizontal rule (`---` on its own line) becomes a section break:

---

Lists work as usual:

1. First item, with a footnote attached.[^list]
2. Second item
   - a nested point
   - another one

## Figures

### A normal figure

{% include figure.html src="/images/posts/vbn-datasets/speed.png" alt="Example images from the SPEED dataset" caption="A figure with a caption, from the `figure.html` include." %}

Text after the figure continues here, and a note can sit right after a figure.[^after-figure]

### A wide figure

Add `wide=true` to let a figure extend into the right margin on wide screens. Sidenotes move below it automatically.[^wide]

{% include figure.html iframe="/assets/plotly/fib_5000_sphere.html" height="460" wide=true caption="An interactive Plotly figure in an iframe, extended into the margin." %}

## Code and maths

Inline `code` and code blocks:

```python
def pose_error(q_est, q_true):
    """Angle between two unit quaternions, in radians."""
    dot = abs(sum(a * b for a, b in zip(q_est, q_true)))
    return 2 * math.acos(min(1.0, dot))
```

Maths uses MathJax. Inline: $$E = mc^2$$. Display:

$$
\theta = 2 \arccos \left( \lvert \langle q_{\text{est}}, q_{\text{true}} \rangle \rvert \right)
$$

| Dataset | Images | Real images |
|:--|--:|--:|
| SPEED | 15,300 | 300 |
| SPEED+ | 69,531 | 9,531 |

## Long notes

A long footnote shows how sidenotes stack when they would overlap.[^long] A second note right after it is pushed down below the first.[^short]

[^how]: Write `text[^name]` in the text and `[^name]: The note.` anywhere in the post. The notes are numbered automatically in the order they are referenced.
[^modes]: The full list of footnotes is always repeated at the end of the post, so notes also work without JavaScript and for screen readers.
[^fonts]: Warnock Pro itself is only available through an Adobe Fonts subscription. If you add an Adobe Fonts kit for it to the page head, it is used automatically.
[^list]: Footnotes work inside lists too.
[^after-figure]: Sidenotes align with the line that holds the reference.
[^wide]: This note is placed so that it doesn't overlap the wide figure below.
[^long]: This is a deliberately long note. It runs over several lines so that the next note, which is referenced on almost the same line of the main text, would overlap it if the layout did not push it down. LessWrong handles this the same way: notes keep their order and move down just enough to stay readable.
[^short]: A short note.
