# Khushi Gupta, portfolio

Live at [khushi0389.github.io/My_Portfolio](https://khushi0389.github.io/My_Portfolio/)

Plain HTML, CSS and JavaScript, with no build step and no framework. Open `index.html` through any local server, for example `python3 -m http.server`.

| File | What it does |
| --- | --- |
| `index.html` | All the text, project links and certificates |
| `style.css` | Colours, type and layout. The colours are the variables at the top |
| `script/source.js` | The code beside the portrait, which is `script/main.js` writing itself |
| `script/main.js` | Name and project effects, skills, certificate viewer and contact form |
| `script/email.min.js` | EmailJS browser SDK 4, which sends the contact form |
| `files/Khushi_Gupta_CV.pdf` | The CV behind the download button |

To add a project, copy an `<article class="step">` in `index.html`, and give it a new `id`. Skills link to projects by that `id`, in `data-used`.

All motion switches off for visitors whose device asks for reduced motion.
