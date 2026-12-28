# Quillcrest

Learn English by typing and writing: **listen, type, recall, write**. The app is made for Uzbek speakers at
about B1 level. It works on a computer with a keyboard, and [on a phone](#on-a-phone) with one hand.

- 52 lessons, from A2 to B2: 13 with words and 39 with grammar. Every item is one word or form, and one sentence
  with it
- [Learn](#learn): the first page of a lesson, with pictures and a few questions
- 5 modes: Level 1, Level 2, Level 3, Translate and Write
- [Grammar rules](#grammar-rules): find one of 200 rules, and open the lesson that teaches it
- Every word and sentence is read 3 times
- [Practise your own new words](#import-an-exercise): an AI makes an exercise from 40 or 100 words, and you
  import it
- [Movies](#movies): watch a movie from your computer or phone, or type every line of it
- Review after 1, 3, 7, 14 and 30 days
- Stats, a page with your own sentences, and export and import of your progress
- Everything is saved in your browser, without a login
- With a Google account you can [save it online](#your-account) too, and use it on another computer or phone

## Run it

You need [Node.js](https://nodejs.org) 24, or 22.13 and newer.

```bash
npm install     # only the first time
npm run dev     # open http://localhost:3000
```

For daily use, the finished version is faster:

```bash
npm run build
npm start       # open http://localhost:3000
```

The build needs the internet, because it downloads the two fonts. After a change in the project, run
`npm run build` again and restart `npm start`.

## Get a voice

The voice comes from your browser, not from the app. Without an English voice the app shows a notice, and you
can still play. Level 3 then shows the Uzbek text, because there is nothing to hear.

| Browser on Ubuntu | English voice                                                                         |
| ----------------- | ------------------------------------------------------------------------------------- |
| Firefox           | Works                                                                                 |
| Brave             | Close Brave completely, then start it with `brave-browser --enable-speech-dispatcher` |
| Chromium (snap)   | No voice                                                                              |

On Windows and Mac, add an English voice in the speech settings of the computer. On an Android phone, search for
“text to speech” in the Settings and add English. On an iPhone, search for “Voices” there.

## Lessons

The lessons get harder, and their numbers show the order. At the top of the **Lessons** page you choose **All**,
**Words** or **Grammar**.

### Learn

Learn is the first page of every lesson. It has no points, and you can open it again at any time.

- **A lesson with words** shows every word with its picture, its pronunciation and the Uzbek word. Click a card, or
  press its number, to hear the word.
- **A lesson with grammar** shows the rule: a drawing, examples and a small table. Then come 4 to 6 questions. After an
  answer, the drawing shows the part that explains it.

### Grammar rules

Open **Grammar rules** in the menu, or press 9. The 200 rules are in 10 groups of 20. A rule shows its number, its name,
a short explanation and one sentence with the Uzbek text. Click it to open Learn of its lesson. When you finished this
Learn, the rule has a tick.

The search finds a number, a name, a form or words from the sentence, for example `57`, `passive` or `used to`. On a
phone the groups are closed at first. Tap a group to open it.

## Practise

Every item gives two steps: first you type the word, then the sentence. An exercise can also have mixed
sentences: each one comes when you know all of its words. Every step has its own points.

| Mode      | You see                                          | You hear                  |
| --------- | ------------------------------------------------ | ------------------------- |
| Level 1   | The English text                                 | 3 times                   |
| Level 2   | The Uzbek text and the first letter of each word | 3 times                   |
| Level 3   | Only an empty text box                           | 3 times                   |
| Translate | The Uzbek text                                   | Only after the answer     |
| Write     | A word for your own sentence                     | When you press the button |

In **Settings** you choose the voice, the speed (0.6x to 1.2x) and how many times the audio repeats (1 to 5).

### Keys

| Key              | What it does                                                        |
| ---------------- | ------------------------------------------------------------------- |
| Enter            | Start. Then check the answer, and go to the next step               |
| Space            | In Levels 1 and 2: next word. On the last word it checks the answer |
| Ctrl + '         | Play all the readings again                                         |
| Ctrl + Shift + ; | Hint for this word. Press it again to see the whole word            |
| Ctrl + ;         | Show the answer                                                     |
| S                | Save the word, when the card with the answer is open                |
| Esc              | Pause. Press it again to go on                                      |
| 1, 2, 3          | In Write: rate your sentence                                        |
| 1 to 9           | Open a page from the menu                                           |

### Points

| Answer                | Points | Combo        |
| --------------------- | ------ | ------------ |
| Right the first time  | 100    | Grows        |
| Right after a mistake | 50     | Back to zero |
| Right with a hint     | 20     | Stays        |
| Answer shown          | 0      | Back to zero |

- **Accuracy** counts the words that were right on the first check, without a hint.
- **Words per minute** uses five letters as one word, like other typing tests. Long pauses do not count.
- Every step that was not right the first time goes to **Review**. A right answer there moves it one step on
  (1, 3, 7, 14, 30 days). A mistake sends it back to the first step.

## Movies

Open **Movies** in the menu, or press 8. The movie plays to the end of a line and stops there. You type the
line. When it is right, the movie goes on by itself to the end of the next line.

1. Press **Open the subtitles** and choose the English subtitles.
2. Press **Open the movie file** and choose the movie. It stays on your device: nothing is sent or copied.
3. Look at the number of lines and the first 5 lines. Then press **Add this movie**.

When you open a movie, you choose **Practise** or **Watch**. Practise stops at every line, and you type it. Watch is
a normal player without stops. You can change between them at any moment.

A long movie has parts of 20 lines, and every part has its own results page. Every line is saved. After a
reload, open the movie file again, because the browser forgets it. Then you go on from the same line.

### Choose the times

Before you start, you can press **Choose the times** and practise only a piece of the movie, for example from
0:35:00 to 0:40:00. Write the times, or move the two handles on the bar (with the keyboard: Left and Right, 10
seconds). There are also buttons for **To the end** and **Last 20 minutes**. The bar shows the lines that you
finished in this level.

- A line that is playing at the start or the stop time is always played whole.
- After your own times, **Go on** opens the next piece of the same length.
- To stop earlier, press Esc and then **Finish here**. **Go on** continues with the lines that are left.
- Each level has one open round. When you start another one, the open round ends, and its finished lines stay.
- The button of a level goes on with the open round. Without one, it starts at the next line that is not finished.

### Levels and keys

| Level   | You see                       |
| ------- | ----------------------------- |
| Level 1 | The line                      |
| Level 2 | The first letter of each word |
| Level 3 | Only an empty text box        |

In Practise, the keys are the same as in a lesson, with these differences:

| Key                | What it does in Practise                                                 |
| ------------------ | ------------------------------------------------------------------------ |
| Ctrl + '           | Plays only this line again                                               |
| Enter              | Checks the line. With nothing typed, it skips to a line that is far away |
| Page Up, Page Down | 10 seconds back or forward. Press it more times to go further            |
| Ctrl + Enter       | Changes to Watch                                                         |
| Esc                | Pauses the movie and the clock                                           |

In Watch nothing is typed, so single keys work:

| Key           | What it does in Watch                           |
| ------------- | ----------------------------------------------- |
| Space         | Play or pause                                   |
| Left, Right   | 10 seconds back or forward                      |
| Up, Down      | Louder or quieter                               |
| M             | Mute                                            |
| F             | Full screen                                     |
| C             | Subtitles on or off. They are off at first      |
| Enter         | Practise from here, from the start of this line |

If the next line is more than 3 seconds away, you also see the button **Skip to the next line**.

Practising a movie counts in Stats, but it makes no review cards, because Review needs an Uzbek text. Watching does
not count.

### Move in the movie

Under the movie there is a bar for the whole movie. Click it or drag it to go to another time. The lines that you
finished in this level have a colour there.

- If you go back in Practise, your typed text stays. The movie plays to the same line again and stops there.
- If you go forward past the line that you are typing, this round ends and a new one starts there. Finished lines are
  saved. The lines between are not finished, but they are not mistakes.
- If you go back to a time before the round, a new round starts there too.
- A new round goes to the stop time of the round before, or to the end of the movie when you are past that time.
- After the last line there is nothing to type, so in Practise you stay where you are.

The volume is saved in this browser, but it is not in the export.

### Subtitles

The app reads `.srt`, `.vtt` and plain text with a start time before each line:

```text
0:05 Good morning.
0:08 Is the train late again?
1:02:33 See you tomorrow.
```

You type only what people say. Sounds like `[door closes]`, songs with ♪, names like `JOHN:` and ads are taken
out. If the app cannot read the file, it says which line has the problem.

Are the subtitles too early or too late? Press Esc. Move them with −1, −0.1, +0.1 and +1 second, and press
**Play this line** to hear if they fit. This is saved for each movie.

### If the movie does not play, or has no sound

A browser does not know every kind of movie file. The free program [ffmpeg](https://ffmpeg.org) makes a new file that
works:

```bash
ffmpeg -i movie.mkv -map 0:v:0 -map 0:a:0 -c:v copy -c:a aac -ac 2 movie.mp4
```

If the new file has no picture, use `-c:v libx264 -pix_fmt yuv420p` in place of `-c:v copy`. This is slower. To
take the subtitles out of the movie:

```bash
ffmpeg -i movie.mkv -map 0:s:0 movie.srt
```

## On a phone

The phone has the same pages, modes and points, but the screens are made for one thumb.

### Open it on the phone

- **From the internet:** open your [Vercel address](#put-it-on-the-internet-with-vercel) in the browser of the phone.
- **From your computer:** the phone must be in the same Wi-Fi. Run `npm run build` and `npm start`, and open the
  address after `Network:` in the terminal, for example `http://192.168.1.10:3000`. With `npm run dev` this does not
  work: Next.js then answers only your own computer, and the pages on the phone stay empty.

The phone has its own progress. To take it over from the computer, press **Save online** on the computer and **Load
online save** on the phone (see [Your account](#your-account)). At the Wi-Fi address you can sign in only after you add
this address in Firebase, in **Authentication, Settings, Authorized domains**. Without an account, send the file from
**Settings, Export progress** to the phone, and import it there.

### The pages

A bar at the bottom has **Home**, **Lessons**, **Movies**, **Review** and **More**. The number at Review says how many
words and sentences wait today. **More** opens the other pages. The bar goes away while you write in a text field.

Every lesson is one short card with a button for the next step, for example **Go on: Level 2**. Tap the card to see
Learn and all five modes.

### Practise with your thumb

Tap **Start**, and the keyboard opens. It stays open until the end of the round. The buttons are directly above it:

| Button | What it does                                                                                  |
| ------ | --------------------------------------------------------------------------------------------- |
| Again  | Plays the audio again. In a movie, it plays this line again                                   |
| Hint   | Hint for this word. Tap it again to see the whole word                                        |
| Answer | Shows the answer                                                                              |
| Check  | Checks the answer. After that it is **Next**. In a movie it can also be **Skip** or **Go on** |

- In Write, the buttons are **Listen**, **Example** and **Check**. Tap the text to open the keyboard.
- Tap a wrong word to select it. Then write it again.
- The button at the top right makes a pause. There you see the time, the score and the full title, and you turn the
  sounds on or off.
- You can close the keyboard, for example to see more of the movie. Tap your text to open it again.
- The app shows no keys on a phone. But if you connect a keyboard, all the keys still work.

### Movies on a phone

1. Copy the movie file to the phone, best as an `.mp4` file. The program ffmpeg can
   [make one](#if-the-movie-does-not-play-or-has-no-sound) on the computer.
2. The lines come with **Load online save**, or you copy the subtitles too and add the movie on the phone.
3. Open **Movies**, choose a level, and tap **Open the movie file**.

- In Practise, tap the movie to see its controls for 3 seconds: 10 seconds back and forward, play, the bar for the
  whole movie, and **Watch**. A double tap on the left or right side goes 10 seconds back or forward.
- Turn the phone on its side. In Practise, the movie is then on the left and your text on the right. In Watch, the
  movie fills the screen.
- In **Choose the times**, tap **Start** or **Stop**. Then move this time with the bar, or with −10 s and +10 s. The
  movie shows the place.
- Change the volume with the buttons of the phone. An iPhone has no button for full screen, because its browser cannot
  show a page like that.

## Import an exercise

Open **Import exercise** in the menu, or press 6.

### From your new words, with an AI

1. Press **Copy the prompt**, or the C key. Paste the prompt in an AI chat.
2. Add your new words at the end, for example 40 or 100 words, and send it. You can write a translation next to a
   word, and the AI uses this meaning.
3. Copy the answer. On the Import page, press Ctrl + V.
4. Look at the preview: title, level and size. Then press **Import**. The exercise is now on the Lessons page, with
   every level and mode. It also works in Review and Stats.
5. One answer has 20 words. Write “next” in the chat to get the next 20 words, and paste the new answer too.

From 20 words, the AI makes one exercise with these steps:

| Step                                                 | Example                                           |
| ---------------------------------------------------- | ------------------------------------------------- |
| The new word                                         | launch                                            |
| Its own sentence                                     | Our small team launched the app in three months.  |
| After every 5 words: 2 sentences that mix your words | We launched the app two days before the deadline. |
| At the end: a short story in 4 sentences             | It uses as many of your words as possible         |

Check the Uzbek text, because an AI can make mistakes.

The prompt says that your level is B1. When your level changes, change it in the chat, or in `lib/ai-prompt.ts`. The
number of words in one exercise is there too.

### From a file

Press **Open a file**, or drop a `.json` file on the text box. A text with more than one exercise is fine: the page
shows one after the other.

### The format

This is a complete exercise. You can copy it and import it:

```json
{
  "version": 1,
  "id": "university-words-01",
  "title": "University words 1",
  "level": "B1",
  "items": [
    {
      "word": "deadline",
      "partOfSpeech": "noun",
      "ipa": "/ˈdedlaɪn/",
      "uzbek": "topshirish muddati",
      "sentence": "The deadline for this project is Friday.",
      "sentenceUzbek": "Bu loyihaning topshirish muddati juma kuni.",
      "formInSentence": "deadline",
      "note": "Use 'the deadline for' before a task."
    }
  ]
}
```

| Field            | What it is                                                         |
| ---------------- | ------------------------------------------------------------------ |
| `version`        | Always `1`                                                         |
| `id`             | A name that no other exercise has. Your progress is saved under it |
| `title`          | The name on the screen                                             |
| `level`          | The English level: `A2`, `B1` or `B2`                              |
| `items`          | A list of 1 to 100 items                                           |
| `mixedSentences` | **Not required.** A list of sentences that mix the words           |
| `topic`          | **Not required.** `words` or `grammar`. Without it, it is `words`  |
| `learn`          | **Not required.** The first page of a grammar lesson, see below    |

Every item has these fields:

| Field               | What it is                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `word`              | The word or phrase to learn                                                                   |
| `partOfSpeech`      | For example `noun`, `verb` or `phrasal verb`                                                  |
| `ipa`               | Pronunciation, for example `/ˈdedlaɪn/`                                                       |
| `uzbek`             | Translation of the word                                                                       |
| `sentence`          | One sentence with the word                                                                    |
| `sentenceUzbek`     | Translation of the sentence                                                                   |
| `formInSentence`    | The word as it is in the sentence, for example `launched` for `launch`                        |
| `note`              | One short tip                                                                                 |
| `acceptedSentences` | **Not required.** Other right answers in Translate: `["First sentence.", "Second sentence."]` |
| `picture`           | **Not required.** The name of a picture in `public/pictures`, for example `carrot`            |

A mixed sentence has only `sentence`, `sentenceUzbek` and, if you want, `acceptedSentences`:

```json
"mixedSentences": [
  {
    "sentence": "We launched the app two days before the deadline.",
    "sentenceUzbek": "Biz ilovani muddatidan ikki kun oldin ishga tushirdik."
  }
]
```

The app finds your words in it, also in other forms (`launched`, `children`, `easier`). Mixed sentences stay in the
order of the file.

In `acceptedSentences` you do not need other capital letters, punctuation or short forms (`I'm` = `I am`), because
they are never a mistake.

### A grammar lesson

With `"topic": "grammar"`, every `word` is a form, for example `has lived`. In Write and in the colours of a sentence,
only this exact form counts, and not `lives` or `lived`. The field `learn` is the first page of the lesson:

```json
"topic": "grammar",
"learn": {
  "question": "Finished, or still true?",
  "picture": "have-lived",
  "examples": [
    { "english": "I **have lived** here since May.", "uzbek": "May oyidan beri shu yerda yashayman." }
  ],
  "table": [
    ["I, you, we, they", "**have** lived"],
    ["he, she, it", "**has** lived"]
  ],
  "choose": [
    { "sentence": "She ___ here for ten years.", "options": ["lives", "has lived"], "right": "has lived" }
  ]
}
```

| Field of `learn` | What it is                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `question`       | The question that the grammar answers                                                        |
| `picture`        | **Not required.** The name of a drawing in `components/pictures`                             |
| `examples`       | Sentences with their Uzbek text. The words between `**` have a colour                        |
| `table`          | **Not required.** The forms, row by row                                                      |
| `choose`         | Questions with 2 to 4 answers. `___` is the place of the answer, and `right` is the right one |

### If something is wrong

The page shows where the problem is, and it imports nothing. For example:

> **Item 3, “note”**
> This field is missing.

> **Item 2, “uzbek” (line 21)**
> A comma is missing after this.

Change the text in the box, and it is checked again. Or press **Copy the problems** and paste them in the AI chat, so
the AI can correct its answer.

### If you already have this id

The page asks what to do:

- **Replace:** the new exercise takes the place of the old one. You keep your progress for the words that stay.
- **Keep both:** the new one gets another id and a number after its title.

### Rename, export, delete

Your exercises are in a list at the bottom of the Import page. **Export** saves one exercise as a `.json` file, so
you can send it to a friend or open it in another browser. After **Delete** you can press Undo.

## Add a lesson to the app

An imported exercise is only in your browser. A lesson in `data/lessons` is there for everybody who opens the app.
The format is the same.

1. Put the `.json` file in `data/lessons`, for example `53-university-words.json`. The number is the place in the
   list. Every exercise needs its own file. A file from **Export** works as it is.
2. The `id` is part of the address of the lesson, so use only a-z, 0-9 and `-`.
3. Reload the page. If something is wrong in the file, the app shows the file name and a list of what to fix.
4. Add the name of the file to the list in `tests/course.test.ts`, because the tests know every lesson.

If you add `"$schema": "../lesson.schema.json",` after the first `{`, your code editor also shows mistakes while
you type.

After you start a lesson, do not change its `id`, or the text of `word` and `sentence`. Your old progress is saved
under them.

## Your progress

Progress is saved in one browser, for one address. So Firefox and Brave have different progress, and
`localhost` and your Vercel address too. To move it, use **Settings, Export progress**, and then **Import
progress** in the other browser. The file also has your own exercises, your settings and the lines of your
movies, but not the movie files. It is a good backup too, because clearing the browser data deletes everything.
Old files still work. With an [account](#your-account) you need no file.

## Your account

This is not required. Without an account, the app works the same, and your progress is saved in the browser.

Press **Sign in** at the bottom of the menu (on a phone: at the top) and choose your Google account. Then the menu
shows your picture, name and email. Press them for **Account and saving**, **Use another account** and **Sign out**.

On the **Account** page you see when you saved last, and two buttons:

- **Save online:** sends your progress, settings, exercises and the lines of your movies, but never a movie file.
  It is the same text as **Export progress**.
- **Load online save:** puts the save in place of what is in this browser. It asks first, and you can press Undo.

Nothing is sent by itself, so press **Save online** when you finish practising. If the online save came from another
browser, the app asks before it writes over it. When you sign out, your progress stays in this browser. So on a
computer that you share, the next person sees it too.

### Connect your Firebase project

The free plan is enough. Do this once, on [console.firebase.google.com](https://console.firebase.google.com):

1. Create a project. You do not need Google Analytics.
2. Open **Authentication**, press **Get started** and turn on **Google** as a sign-in method.
3. Open **Realtime Database** and create a database in locked mode. On its **Rules** tab, paste the text of
   `database.rules.json` and press **Publish**. These rules let every user see only their own save. Does another app
   use this database already? Then do not replace its rules: add only the `"quillcrest"` block inside `"rules"`.
4. In **Project settings**, add a **Web app** (the `</>` button). Firebase shows its config.
5. Make a file with the name `.env.local` in this folder, and copy the four values into it:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_DATABASE_URL=...   # also at the top of the Realtime Database page
```

Then stop the app and start it again. For `npm start`, run `npm run build` first.

These values are not secret: every visitor of the app can see them. The rules protect your data. If you put the app
online, other people can also sign in and use your project for their own saves. They cannot see yours.

## Put it on the internet with Vercel

You need no environment variables and no special settings. For Firebase, add the four values above in the Vercel
project under **Settings, Environment Variables**, and deploy again. Then add your Vercel address in Firebase, in
**Authentication, Settings, Authorized domains**.

**With GitHub:** push this folder to a GitHub repository, open [vercel.com/new](https://vercel.com/new), choose
the repository and press Deploy. After that, every push makes a new version.

**Without GitHub:**

```bash
npx vercel          # the first time: log in and answer the questions
npx vercel --prod   # put a new version online
```

## Use it from an AI app (MCP)

The app has an MCP server at `/api/mcp`, in the file `app/api/mcp/route.ts`. With it, an AI app can make exercises for
you. Write, for example: “Make a Quillcrest exercise from these words: borrow, deadline, improve”. Then:

1. The AI writes the exercise, and the app checks it. If something is wrong, the AI corrects it.
2. You get a link. Open it in the browser where you practise.
3. Look at the exercise and press **Import**. Before that, nothing changes in the app.

The link works for about one day. On your own computer, it works until you stop the app. After you press **Import**, the
exercise is saved in your browser like every other one.

| Tool                 | What it does                                                                      |
| -------------------- | --------------------------------------------------------------------------------- |
| `create_exercise`    | Checks a new exercise and gives the link                                          |
| `get_exercise_rules` | Tells the AI how to write a good exercise, with the rules from `lib/ai-prompt.ts` |
| `get_practice_text`  | Gives the sentences of one lesson: `easy` is level A2, `hard` is B1 or B2         |

Only an app that knows your token can use it. Make a long random text for the token, for example with
`openssl rand -hex 32`, and put it in `.env.local`. For Vercel, add it to the Environment Variables too, and deploy
again. Without a token the server answers to nobody.

```bash
MCP_TOKEN=...
```

To connect Claude Code, start the app and run this with your token. For the version on Vercel, use its address in place
of `http://localhost:3000`.

```bash
claude mcp add --transport http quillcrest http://localhost:3000/api/mcp --header "Authorization: Bearer YOUR_TOKEN"
```

This token is secret, so do not share it, and do not start its name with `NEXT_PUBLIC_`.

## Change the code

```bash
npm run check   # types, lint, tests and build
npm test        # only the tests
```

| Folder         | What is inside                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------ |
| `app/`         | The pages. `(main)` has the menu, `practice` is full screen, `api/mcp` is the MCP server         |
| `components/`  | The screen parts. `practice/` is the game, `learn/` is Learn, `pages/` are the other pages       |
| `data/`        | The lessons of the app in `lessons/`, and the list of the 200 grammar rules                      |
| `lib/`         | The rules: checking answers, points, review, lesson format, stats. Almost all are pure functions |
| `store/`       | Saved progress, settings, exercises and movies (Zustand, localStorage), and who is signed in     |
| `theme/`       | The colours and sizes for the Astryx components                                                  |
| `hooks/`       | Voice, timer, keys, touch and the movie player                                                   |
| `tests/`       | Tests for `lib/` and `store/`                                                                    |

The buttons, menus, forms and cards are from [Astryx](https://github.com/meta/astryx), a free design system. The
typing screen has its own fields, so a click never takes the cursor out of the text. The app's colours are in
`app/globals.css` and in `theme/source.ts`. After a change in `theme/source.ts`, make the other files in `theme/`
again:

```bash
npx @astryxdesign/cli@0.7.35 theme build theme/source.ts --out theme/quillcrest.css
```

A touch screen has its own practice screen in `components/practice/phone/`, with the same rules for answers. There is
one text field for the whole round, because a phone closes the keyboard when the field goes away.
`hooks/useVisibleArea.ts` knows which part of the screen the keyboard leaves free. In the styles, `phone:` means a
narrow screen, or a low one with touch, and `pointer-coarse:` means every touch screen.

The lines of a movie use the same rules as a lesson. `lib/subtitles.ts` reads the subtitles. `lib/movies.ts` chooses
the lines of a round, and says where the movie waits and what happens when you go to another time.
`lib/movie-progress.ts` knows the finished lines, and `hooks/useMoviePlayer.ts` plays and stops the movie.

The lessons are not inside the pages. Every page gets them from one address, `/lessons.json`, which `npm run build`
makes from the files in `data/lessons` (`app/lessons.json/route.ts`). The browser loads them one time for each visit.
`data/grammar-rules.json` has the number, the name and the unit of every rule. Only the page **Grammar rules** loads
it. The drawings of the grammar lessons are in `components/pictures/`: each one is a file, and they use the same parts
from `parts.tsx`.

The lesson format is in `lib/lesson-file.ts`. The file `data/lesson.schema.json` is made from it, so do not edit
it by hand. After a change of the format, run `npx vitest run -u` to make it again.

The name of the app and of the bird (Safar, a hoopoe) are in `lib/app.ts`. The bird is drawn in
`components/Hoopoe.tsx`, and the icon is `app/icon.svg`.

The pronunciation in the lessons is British.

## Later

Feedback from an AI on your own sentences, with a short explanation in Uzbek. This needs a server route, so the
API key never reaches the browser.
