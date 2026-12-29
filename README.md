# Interview Coach

A free, open-source handbook for data and AI interviews. It works on iPhone, iPad, Android and computers, also without internet.

**Open the app: https://hanith1362.github.io/interview-coach/**

You only read. There are no tests, and every answer is open.

## What is inside
- 39 handbooks with 10 chapters each, with diagrams you can tap
- 59 full lessons, like a book: why something exists, how it works inside, examples with real output, and what to do when it breaks
- 47 job roles: data engineer, data analyst, AI engineer, data scientist, clinical programmer and more
- 39 topics: SQL, Python, Spark, Snowflake, dbt, Databricks, AWS, Azure, Power BI, machine learning, LLMs, LangChain, LangGraph and more
- Each topic: concepts, questions with spoken answers, comparisons, examples, real scenarios, and fixes for common problems
- Job description page: paste a job posting and see what to read
- Your notes and saved items stay on your phone. There is no account, no tracking and no server.

## Put it on your phone
**iPhone or iPad:** open the link in Safari > Share > Add to Home Screen > Add.

**Android:** open the link in Chrome > three dots > Install app.

Open the new icon once with internet. After that it works offline.

## Your own projects and companies
This open version has no personal data. Add companies in the app under **Calls**. You can keep a private personal file on your phone (Settings > Restore). Never upload it here.

## Change something
You need Python 3. No other tools are needed to build.
```
python3 tools/build.py        # content/ -> docs/*.json, and it lists mistakes
python3 tools/run_lessons.py  # only after you change an example in a lesson
python3 tests/content.py      # checks links, missing parts and double questions
python3 tools/offline.py      # makes the offline file again
python3 -m http.server -d docs 8000    # then open http://localhost:8000
```
| Folder | What it is |
|---|---|
| `content/` | All lessons as simple text files |
| `docs/` | The app. GitHub Pages shows this folder |
| `tools/` | Build scripts. `tools/apk.py` makes an Android APK |
| `tests/` | Automatic checks |

See [CONTRIBUTING.md](CONTRIBUTING.md) to fix a mistake or add a question.

## Quality
The SQL, Python and PySpark examples were run, and "Output" shows the real result. "Example result" was written by hand. Large parts of the text were written with the help of AI and were not reviewed line by line by an expert. If you find a mistake, please open an issue.

## License
MIT, see [LICENSE](LICENSE). The app also contains [CodeMirror](https://codemirror.net/5/) (MIT) for colored code and the [Red Hat fonts](https://github.com/RedHatOfficial/RedHatFont) (SIL Open Font License 1.1).

This is an independent project. Product names belong to their owners.
