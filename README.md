# Khushi Gupta, portfolio

Live at [khushi0389.github.io/My_Portfolio](https://khushi0389.github.io/My_Portfolio/)

Plain HTML, CSS and JavaScript, with no build step and no framework. Open `index.html` through any local server, for example `python3 -m http.server`.

| File | What it does |
| --- | --- |
| `index.html` | All the text, project links and certificates |
| `style.css` | Colours, type and layout. The colours are the variables at the top |
| `script/wires.js` | The wires in the hero, routed live with a shortest-path search |
| `script/dots.js` | The 900 dots that draw each project |
| `script/main.js` | Name effect, skills pinout, certificate viewer and contact form |
| `script/email.min.js` | EmailJS browser SDK 4, which sends the contact form |
| `files/Khushi_Gupta_CV.pdf` | The CV behind the download button |

To add a project, copy an `<article class="step">` in `index.html`, give it a new `id` and `data-shape`, and add a shape with that name in `script/dots.js`.

All motion switches off for visitors whose device asks for reduced motion.
