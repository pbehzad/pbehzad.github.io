# Content Management Guide

This directory defines the schemas and types for the portfolio content. Structured metadata uses JSON and long-form composition, text, event, and About bodies use HTML.

## Directory structure

```
project root/
├── content-data/      # Ignored local-development content and media
└── src/data/
    ├── types/         # TypeScript type definitions
    ├── schemas/       # Zod validation schemas
    └── README.md      # This file
```

Production may instead read the same content layout from the configured GitHub content repository. Do not commit `content-data/`, tokens, or private content to this repository.

## How to Edit Content

Use `/admin` for normal content work. The panel includes editors for the home
page, compositions, events, texts, tools, profile, and contact details. The
JSON examples below document the underlying storage format and are mainly
useful for migrations or recovery.

### 1. Editing Compositions

For direct local recovery or migration work, edit `content-data/compositions.json`.

```json
{
  "id": "unique-slug",
  "slug": "unique-slug",
  "title": "COMPOSITION TITLE",
  "year": 2025,
  "instruments": "INSTRUMENTATION",
  "duration": "10'00\"",
  "description": "Brief description",
  "program_notes": "Detailed program notes",
  "score_url": "/media/scores/composition.pdf",
  "audio_urls": ["/media/audio/composition.mp3"],
  "video_url": "https://youtube.com/watch?v=...",
  "tags": ["tag1", "tag2"],
  "featured": true,
  "status": "published",
  "premiere": {
    "date": "2025-01-15",
    "location": "Concert Hall, City",
    "performers": "Ensemble Name"
  },
  "related_texts": ["text-slug"],
  "created_at": "2025-01-01T00:00:00Z",
  "updated_at": "2025-01-01T00:00:00Z"
}
```

**Key Fields:**
- `id` & `slug`: Unique identifier (use lowercase-with-hyphens)
- `status`: Either `"draft"` or `"published"`
- `featured`: Set to `true` for homepage display
- `tags`: Array of keywords for search/filtering

### 2. Editing Texts

#### Metadata

For direct local recovery or migration work, edit `content-data/texts.json`.

```json
{
  "id": "unique-slug",
  "slug": "unique-slug",
  "title": "ESSAY TITLE",
  "year": 2023,
  "type": "essay",
  "description": "Brief description",
  "abstract": "Academic abstract",
  "content_file": "unique-slug.html",
  "pdf_url": "/media/pdfs/essay.pdf",
  "external_url": "https://journal.com/article",
  "tags": ["philosophy", "aesthetics"],
  "featured": true,
  "status": "published",
  "published_in": "Journal Name, Vol. 1",
  "related_compositions": ["composition-slug"],
  "created_at": "2023-01-01T00:00:00Z",
  "updated_at": "2023-01-01T00:00:00Z"
}
```

#### Content: Create/Edit HTML in the Text admin editor

```html
<h2>Section heading</h2>
<p>Your long-form text goes here.</p>
<p><a href="https://example.com">Links work too</a>.</p>
```

Legacy `.md` text bodies remain readable. Opening and saving one in the admin
converts its rendered body to an HTML file.

**Text Types:**
- `"essay"` - Long-form essays
- `"article"` - Articles and papers
- `"paper"` - Academic papers
- `"note"` - Short notes/thoughts

### 3. Editing Tools

For direct local recovery or migration work, edit `content-data/tools.json`.

```json
{
  "id": "tool-slug",
  "slug": "tool-slug",
  "name": "TOOL NAME",
  "year": "2024",
  "description": "What the tool does",
  "category": "web-audio",
  "technologies": ["JavaScript", "Web Audio API"],
  "url": "https://tool-url.com",
  "github_url": "https://github.com/user/repo",
  "image_url": "/media/images/tool.png",
  "featured": true,
  "status": "published",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

**Categories:**
- `"web-audio"` - Web Audio tools
- `"max-msp"` - Max/MSP patches
- `"notation"` - Notation tools
- `"composition"` - Composition tools
- `"other"` - Other tools

**Status Options:**
- `"published"` - Live on site
- `"in-progress"` - Shows as ongoing
- `"draft"` - Hidden from site
- `"archived"` - Hidden but preserved

### 4. Editing Profile (About Section)

For direct local recovery or migration work, edit `content-data/profile.json`.

```json
{
  "name": "Your Name",
  "title": "TITLE 1",
  "subtitle": "TITLE 2",
  "tagline": "YOUR × TAGLINE × HERE",
  "bio": "Your short bio",
  "about_sections": [
    {
      "id": "long-bio",
      "title": "Long bio",
      "html_content": "<p>Your longer biography.</p>",
      "link_url": null,
      "link_label": "",
      "visible": true,
      "initially_open": false
    },
    {
      "id": "german-bio",
      "title": "Deutsche Biografie",
      "html_content": "<p>Ihre deutsche Biografie.</p>",
      "link_url": null,
      "link_label": "",
      "visible": true,
      "initially_open": false
    }
  ],
  "specializations": [
    "SPECIALIZATION 1",
    "SPECIALIZATION 2"
  ],
  "skills": [
    {
      "category": "CATEGORY NAME",
      "items": ["SKILL 1", "SKILL 2"]
    }
  ],
  "education": [],
  "awards": [],
  "updated_at": "2025-01-01T00:00:00Z"
}
```

### 5. Editing Contact Info

For direct local recovery or migration work, edit `content-data/contact.json`.

```json
{
  "email": "your.email@domain.com",
  "github": "github.com/username",
  "website": "yourdomain.com",
  "linkedin": "linkedin.com/in/username",
  "soundcloud": "soundcloud.com/username",
  "bandcamp": "username.bandcamp.com",
  "availability_status": "AVAILABLE FOR COMMISSIONS & COLLABORATIONS",
  "updated_at": "2025-01-01T00:00:00Z"
}
```

### 6. Editing Home Page Content

For direct local recovery or migration work, edit `content-data/home.json`.

```json
{
  "hero": {
    "name": "YOUR NAME",
    "title": "TITLE 1",
    "subtitle": "TITLE 2",
    "tagline": "YOUR × TAGLINE × HERE"
  },
  "recent_works": [
    {
      "title": "WORK TITLE",
      "year": 2025
    }
  ],
  "updated_at": "2025-01-01T00:00:00Z"
}
```

## Media Management

The admin file manager at `/admin/files` uses the same storage mode as the
structured content:

- `CONTENT_STORAGE=local` writes binary files to `content-data/media/` and
  serves them through `/api/media/:filename` with PDF byte-range support.
- `CONTENT_STORAGE=github` writes binary files to the `media/` directory of
  `CONTENT_GITHUB_REPO`. Content stores a same-origin `/api/media/:filename`
  URL, so files in a private content repository still work in the browser.

For private GitHub storage, set `CONTENT_GITHUB_OWNER`, `CONTENT_GITHUB_REPO`,
`CONTENT_GITHUB_BRANCH`, and either `CONTENT_GITHUB_TOKEN` or `GITHUB_TOKEN`.
Authenticating the `gh` CLI alone does not automatically provide the token to
the Next.js process.

PDFs can be uploaded or selected directly from the PDF field on text forms and
the Score PDF field on composition forms. Saving published content with one of
those URLs automatically enables the inline flip viewer on its public detail
page. The manager supports PDFs, images, and audio up to 50 MB. You can create
nested folders, move files, rename their display names, search, and filter by
type. Folders are organizational metadata: moving a file never changes its
public URL or breaks existing content. A referenced file cannot be deleted
until it is detached from its composition, text, or tool.

For repository-managed static media outside the admin system, use:

```
public/
└── media/
    ├── audio/        # Audio files (.mp3, .wav)
    ├── scores/       # PDF scores
    ├── images/       # Images (.jpg, .png)
    ├── pdfs/         # Text PDFs
    └── videos/       # Video files (or use external URLs)
```

Reference media in JSON with paths like: `"/media/audio/composition.mp3"`

## Validation

All content is validated with Zod schemas on load. If you see errors in the console, check:

1. **Required fields** are present
2. **Data types** match (strings, numbers, booleans)
3. **URLs** are valid (start with http:// or https://)
4. **Dates** are in ISO format: `"2025-01-01T00:00:00Z"`
5. **Enums** match allowed values (status, type, category)

## How changes reach the public site

Public pages are pre-rendered and served from the CDN.

- Saving in the admin publishes at once: every content write refreshes all public pages.
- Edits made directly in the content repository appear within an hour.
- A failed content read never turns a page into an empty list or a 404, and a build that cannot read content fails instead of deploying an empty site.
- The sitemap gives each page's `updated_at` as its last change, so search engines recrawl what changed. The admin sets `updated_at` on every save; set it yourself when editing files by hand.
- Slugs must be unique within a section. The events admin rejects a slug that is already in use.
- After publishing a new page, request indexing for its URL in Google Search Console (URL Inspection → Request indexing).

## Git Workflow

1. Edit content files
2. Test locally: `npm run dev`
3. Commit changes: `git add . && git commit -m "Update content"`
4. Push: `git push`
5. Deploy (automatic or manual depending on setup)

## Content Best Practices

### IDs and Slugs
- Use lowercase with hyphens: `my-composition`
- Keep them short but descriptive
- Never change after publishing (breaks links)

### Descriptions
- The short `description` of a composition, event, or text takes minimal formatting: `*italic*` (or `_italic_`) for work titles and emphasis, `**bold**` (or `__bold__`) for strong emphasis.
- Everything else stays as typed: line breaks are kept, a blank line starts a new paragraph, and lists, headings, links, and HTML are not interpreted. Write `\*` for a literal asterisk next to a word.
- The meta description and structured data use the same text without the marks.

### Dates
- Always use ISO 8601 format: `"2025-01-15T00:00:00Z"`
- Update `updated_at` when you edit content

### Status Management
- Use `"draft"` while working on content
- Change to `"published"` when ready
- Content is automatically filtered by status

### Tags
- Use lowercase
- Be consistent (e.g., always "electroacoustic" not "electro-acoustic")
- Tags enable search and filtering

### Featured Content
- Set `featured: true` for important works
- Featured items can appear in special sections
- Limit to 3-5 featured items per section

## Troubleshooting

**Content not showing up?**
- Check `status` is `"published"`
- Verify JSON syntax is valid (use a JSON validator)
- Check browser console for validation errors

**API errors?**
- Restart dev server: `npm run dev`
- Check file permissions
- Verify file paths are correct

**TypeScript errors?**
- Run `npm run build` to see all errors
- Check types match schemas
- Ensure all required fields are present

## Future Enhancements

- [ ] Admin panel for visual editing
- [ ] CMS integration (Sanity.io or Contentful)
- [ ] Image optimization pipeline
- [ ] Search functionality
- [ ] Content versioning
- [ ] Draft preview mode
- [ ] Scheduled publishing

## Questions?

Refer to:
- Type definitions in `types/`
- Validation schemas in `schemas/`
- Service layer in `services/contentService.ts`
