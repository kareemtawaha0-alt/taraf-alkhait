المرحلة 1 - تنظيم الفئات وشكل كرت الفئة

استبدل/أضف الملفات التالية بنفس المسارات داخل مشروعك:

1) shared/src/hintCategories.js
   ملف جديد فيه بيانات فئات هنت: الاسم، الوصف، البادج، اللون، والصورة.

2) shared/src/game.js
   أضفت إعدادات التحديات العامة:
   - MEMORY_PREVIEW_SECONDS = 15
   - STEAL_AFTER_SECONDS = 60
   - STEAL_WINDOW_SECONDS = 15
   - STEAL_POINTS = 10

3) shared/src/events.js
   أضفت RESET_HINT_TIMER بدل استخدام string مباشر.

4) shared/src/index.js
   صدّرت بيانات الفئات والإعدادات الجديدة.

5) client/src/components/hint/HintCategoryBoard.js
   صار كرت الفئة يدعم صورة خلفية + طبقة غامقة + اسم + وصف + بادج.

6) client/src/screens/HintGameScreen.js
   الشاشة لم تعد تحتوي تعريف الفئات داخلها؛ صارت تستخدم HINT_CATEGORY_OPTIONS من shared.

7) client/App.js + server/src/socket.js
   حدث reset timer صار من shared events بدل string مباشر.

8) server/src/content/hintChallengeQuestions.js
   ملف جديد فصلت فيه أسئلة تحديات هنت ولاعبين QR عن gameEngine.

9) server/src/services/gameEngine.js
   صار يستورد أسئلة التحديات من server/src/content/hintChallengeQuestions.js.

10) client/public/assets/categories/
   صور SVG مؤقتة للفئات على الويب. لاحقاً تستبدلها بـ WebP/AVIF أو CDN.

بعد الاستبدال شغل:

npm install
npm run dev

أو لو تشغل كل جزء لحاله:

cd server
npm install
npm run dev

cd ../client
npm install
npx expo start -c --web

ملاحظات:
- هذه المرحلة لا تضيف داتا بيس لسه.
- الهدف: تنظيف الأساس، تجهيز الفئات لتكون data-driven، وتحسين شكل كروت الفئات.
- بعد ما تتأكد أن الشاشة اشتغلت، المرحلة الثانية تكون إضافة فئات جديدة وبنك أسئلة منظم.
