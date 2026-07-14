# Creating Docs in MkDocs

This guide is written for developers who are new to MkDocs. It explains the
files you need to touch, where to put new pages, and how to make them appear in
the navigation.

## 1) Understand the project layout

Key paths used in this project:

- `mkdocs.yml`: main configuration file (navigation, theme, plugins).
- `docs/`: all Markdown pages live here.
- `docs/assets/`: images, CSS, and other static assets.
- `docs/theme/overrides/`: HTML template overrides (optional for custom layouts).

If a file is outside `docs/`, MkDocs will not include it in the build.

## 2) Create a new Markdown page

Create a file inside `docs/`. Example:

```
docs/guides/intro.md
```

Use a simple structure first:

```md
# Intro

## Overview
This page explains the basics of Block Builder.
```

## 3) Add the page to navigation

To show the page in the navbar and sidebar, add it to `mkdocs.yml`:

```yaml
nav:
  - Guides:
      - Intro: guides/intro.md
```

Important:
- **Indentation is required** in YAML.
- The position in `nav` controls the order in the UI.
- The label (`Intro`) is what users see.

## 4) Recommended page template

Use this structure so pages are consistent:

```md
# Title

## Overview
Short summary (2-3 sentences).

## Prerequisites
- User role and permissions
- Required data or setup

## Steps
1. Do this
2. Do that
3. Verify the result

## Expected result
Explain what success looks like.

## Troubleshooting
- Issue A: fix or workaround
- Issue B: fix or workaround
```

## 5) Add images and assets

Put images in `docs/assets/images/`:

```
docs/assets/images/example.png
```

Use an absolute site path in Markdown:

```md
![Screenshot](/assets/images/example.png)
```

Tips:
- Use `.png` for screenshots.
- Use `.svg` for icons and diagrams.

## 6) Add code blocks and commands

Always specify the language for syntax highlighting:

```md
```bash
mkdocs serve
```
```

```md
```yaml
theme:
  name: material
```
```

## 7) Use admonitions for callouts

Admonitions help highlight important notes:

```md
!!! note
    Use this for helpful tips.

!!! warning
    Use this for risky steps.
```

## 8) Preview locally

From the project root:

```bash
mkdocs serve
```

Then open `http://127.0.0.1:8000/`.

If changes do not appear:
- Hard refresh the browser.
- Make sure the file is listed in `nav`.
- Check for YAML indentation errors.

## 9) Common mistakes (and fixes)

- **Page does not appear**: file not added to `nav`.
- **404 when clicking link**: wrong path in `nav`.
- **Image not showing**: image not inside `docs/assets/`.
- **Syntax highlighting missing**: missing language tag on code block.

## 10) Style guidelines for developers

- Use clear, action-based headings.
- Keep paragraphs short.
- Prefer numbered steps for procedures.
- Link to related pages at the end.

