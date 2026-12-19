<div align="center">

# 🧠 SentiMind

### YouTube Comment Sentiment Analysis for English & Roman Urdu

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://youtube-sentiment-emotion-analysis.vercel.app)
[![Backend](https://img.shields.io/badge/⚡_API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://youtube-sentiment-emotion-analysis-model-weay.onrender.com/docs)

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)

</div>

---

## ✨ Overview

**SentiMind** reads YouTube comments and tells you how people feel. It understands **English**, **Roman Urdu** and a **mix of both**, and detects the language for you automatically.

## 🚀 Features

- 💬 **Single comment check:** type any comment and get its mood instantly
- 🎥 **YouTube video analysis:** paste a video link and analyze its comments in one go
- 🌍 **Automatic language detection:** English, Roman Urdu or mixed, nothing to choose
- 🤖 **Smart model selection:** the matching model is used for each language
- 📊 **Model performance page:** see how well the models perform

## 💬 Check One Comment

1. 📂 Open the **Single comment** tab.
2. ⌨️ Type a comment in English, Roman Urdu or a mix of both. There is no language to choose: the app detects it for you.
3. 🔍 Click **Check sentiment** to see the mood, the three scores, the detected language and the words the model kept after cleaning.

> 🔀 When a comment is clearly English or Roman Urdu, the matching model is used. When it mixes both languages, both models are used and their scores are blended using the language probabilities.
>
> ⚠️ Comments written in Urdu script are not supported. The app asks you to write them in English letters.

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| 🎨 Frontend | React, Vite, Axios |
| ⚙️ Backend | FastAPI, Uvicorn, Pydantic |
| 🧪 Machine Learning | scikit-learn (SVM), pandas, NumPy, joblib |
| 📺 Data Source | YouTube Data API |
| ☁️ Hosting | Vercel (frontend), Render (backend) |

## 📁 Project Structure

```
SentimentAnalysisProject/
├── 🖥️ backend/
│   ├── app/          FastAPI app (routes, schemas, services)
│   ├── src/          Cleaning, training and evaluation code
│   ├── models/       Saved models
│   ├── data/         English and Roman Urdu datasets
│   ├── reports/      Metrics and EDA reports
│   └── notebooks/    Model experiments
└── 🎨 frontend/
    └── src/          Pages, components and API service
```

## 🔗 Links

- 🌐 **App:** https://youtube-sentiment-emotion-analysis.vercel.app
- 📘 **API docs:** https://youtube-sentiment-emotion-analysis-model-weay.onrender.com/docs

> ⏳ The backend runs on a free plan, so the first request after a quiet period can take 30 to 50 seconds.

---

<div align="center">

Made with ❤️ by **Tanveer Ali**

</div>