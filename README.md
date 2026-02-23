# 📝 GradeUp - Smart Local Mistake Book (智能错题本)

[中文介绍](#中文介绍) | [English Introduction](#english-introduction)

![GradeUp Banner](https://img.shields.io/badge/Web-React%20%7C%20Vite-blue?style=for-the-badge&logo=react)
![No Backend](https://img.shields.io/badge/Privacy-100%25%20Local%20IndexedDB-success?style=for-the-badge)

## 中文介绍

**GradeUp** 是一个无后端、极轻量、高度注重隐私的**纯前端个人移动错题本 Web App**。
告别市面上臃肿的商业 APP 广告和高昂的 AI 消除订阅费，只需拿起手机打开网页，即可用最高清的原生渲染拍下错题，扫去试卷底色，甚至用指尖像橡皮擦一样擦除冗余的手写笔迹，最后完美拼版并通过 AirPrint 一键在 A4 纸上打印成全新的空卷子！

### ✨ 核心特性

- 🔒 **100% 隐私与纯前端离线**: 所有的超高清错题图片与裁剪数据均储存于您本地浏览器的 IndexedDB 中。没有任何服务器上传，在断网环境下也能顺滑使用，没有 5MB 的本地存储限制死机问题。
- 🪄 **专业扫描仪滤镜**: 利用基于底层 Canvas 原生重绘的“魔法棒”强效去黑底滑块，即便是在薄纸上背面临摹透出的字迹也能依靠调高亮对比度精准过滤出纯净的试卷黑白题干。
- 👆 **纯物理指尖橡皮擦**: 无需消耗流量等待云端大模型擦除手写，自带 Canvas 原生“指尖涂抹”功能，用白色数码笔刷一秒擦掉红叉、答题痕迹，只留题干。
- 🖨️ **智能排版系统**: 为打印纸专设的自适应打印预览。无论题图长短大小，都可以针对单独的题目左右滑动精细缩放占位（30% - 100%）。它会自动像俄罗斯方块一样把题目塞满一张 A4 纸并且确保图片不会跨页被粗暴切断。
- ⚡️ **极速秒开**: 基于 Vite + React 现代化架构构建，手机游览器点开即用。

### 🚀 部署到 GitHub Pages (完全免费)

得益于该应用无后端的特性，非常适合挂载在**完全免费的 GitHub Pages** 上作为您私人的线上工具集！

#### 步骤说明：
1. **Fork/Clone 本仓库**，之后先去 `vite.config.ts`（如果没有创建的话先创建它）内，配置基准路径 `base: '/你的仓库名/'`。
2. 安装环境并构建部署：
    ```bash
    npm install
    npm run build
    ```
3. 您可以通过 GitHub Actions 自动部署 `dist` 目录下的构建产物，或者使用 [gh-pages](https://www.npmjs.com/package/gh-pages) 包一键推送到 GitHub 分支：
    ```bash
    npm install -g gh-pages
    gh-pages -d dist
    ```
4. 在 GitHub Repo 中打开 Settings -> Pages，将 branch 指向 `gh-pages` 分支并开启，完成！几分钟后您就可以用手机随时随地通过域名访问了。


---

## English Introduction

**GradeUp** is a backend-free, ultra-lightweight, and privacy-first **100% Client-Side Web App** for organizing, cleaning, and printing students' mistake-books seamlessly from mobile devices.
Say goodbye to ads and expensive AI subscriptions on commercial apps; Just launch the web URL from your phone to take HD photos, binarize out the messy backgrounds natively, erase handwriting with your fingertips, and dynamically lay them out flawlessly for A4 printing via AirPrint.

### ✨ Key Features

- 🔒 **100% Privacy & Offline-Capable**: All your high-res cropped Blobs and metadata stay locally within your browser's IndexedDB. Zero cloud uploads, works fully offline. Storage handles massive image blobs without browser cache-crash limitations.
- 🪄 **Hardware-level Scanner Filter**: A customizable bottom slider to mathematically restructure Canvas raw pixel arrays—easily binarizing and extracting crisp black questions from annoying yellow-ish paper, effectively masking out paper bleed-throughs.
- 👆 **Fingertip Eraser tool**: No need to rely on hefty AI neural networks! Just swipe the customized digital white un-do eraser over the student's red ticks, cross-out scribbles or unnecessary texts, instantly leaving behind freshly clean questions.
- 🖨️ **Dynamic Printing Engine**: Provides a Print Preview Layout Editor. Scale individual images laterally using native sliders without cropping context. The engine (configured heavily via CSS `@media print` features) dynamically stacks questions smartly on A4 limits and guarantees `page-break: avoid`. 
- ⚡️ **Blazing Fast**: Powered by Vite + React + TypeScript. Instant launch.

### 🚀 Deployment to GitHub Pages (100% Free)

Because GradeUp calculates entirely on the front end, it is extremely easy to host as your personal web toolkit using **GitHub Pages** absolutely for free.

#### Quick Deploy:
1. **Fork/Clone the repo**. Ensure you add a `vite.config.ts` (if missing) and set `base: '/YOUR_REPO_NAME/'` so assets route cleanly on GH Pages.
2. Install & Build:
    ```bash
    npm install
    npm run build
    ```
3. Use GitHub Actions for pure CI/CD or quickly push via the [gh-pages](https://www.npmjs.com/package/gh-pages) package:
    ```bash
    npm install -g gh-pages
    gh-pages -d dist
    ```
4. Navigate to your Repository's Settings -> Pages, set the Source to `deploy from a branch` -> `gh-pages` branch, and save! You can now access your app remotely within minutes. 
