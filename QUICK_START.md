# 🚀 Quick Start Guide - Learnetix Frontend

## What's New?

Your app now has **4 professional tabs** at the bottom:
- 🏠 **Home** - Dashboard
- 📹 **Video** - Watch courses
- 📚 **MCQ** - Take quizzes
- 👤 **Account** - Profile

---

## ⚡ Getting Started in 3 Steps

### Step 1: Install Dependencies
```bash
cd "d:\Student Manager\learnetix_frontend"
npm install
```

### Step 2: Start Development Server
```bash
npm start
```

### Step 3: Run on Your Device
```bash
# Android
npm run android

# iOS
npm run ios
```

---

## 🎯 What Each Tab Does

### 🏠 Home Tab
- Shows your welcome message
- Displays course statistics
- Features top 3 courses
- Quick action buttons
- Learning tips

### 📹 Video Tab
- Browse all video courses
- Filter: All, Recent, Bookmarked
- See video duration and views
- Tap to watch

### 📚 MCQ Tab
- Take interactive quizzes
- Multiple choice questions
- See your score instantly
- Retake any time

### 👤 Account Tab
- View your profile
- Check subscription status
- Manage settings
- Contact support
- Logout

---

## 📱 Features

✅ **Professional Design** - Modern UI with smooth animations
✅ **Real-time Data** - Fetches from backend API
✅ **User Authentication** - Secure login/logout
✅ **Progress Tracking** - Monitor your learning
✅ **Responsive** - Works on all screen sizes
✅ **Error Handling** - User-friendly error messages
✅ **Loading States** - Visual feedback while loading

---

## 🔌 Backend API Requirements

Make sure your backend has these endpoints:

```
POST   /login/
POST   /register/
GET    /course/
GET    /course/{id}/
GET    /mcq/
POST   /mcq/submit/
GET    /coupon/
POST   /coupon/apply/
GET    /user/profile/
PATCH  /user/profile/
POST   /video/progress/
POST   /payment/initiate/
POST   /payment/verify/
```

---

## 📋 File Structure

```
src/
├── screens/
│   ├── HomeScreen.tsx (🆕 Redesigned)
│   ├── VideoScreen.tsx (🆕 New)
│   ├── MCQScreen.tsx (🆕 New)
│   ├── AccountScreen.tsx (🆕 New)
│   ├── LoginScreen.tsx (Updated)
│   ├── RegisterScreen.tsx
│   ├── SplashScreen.tsx (Updated)
│   ├── VideoPlayerScreen.tsx
│   └── SubscriptionScreen.tsx
│
├── navigation/
│   └── AppNavigator.tsx (🆕 Tab Navigation)
│
├── services/
│   ├── apiClient.ts
│   ├── courseService.ts
│   ├── authService.ts
│   ├── paymentService.ts
│   └── generalService.ts (🆕 New)
│
└── components/
    └── VideoCard.tsx
```

---

## 🎨 Customization

### Change Colors
Edit the color values in any screen's `styles` object:
```typescript
const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8fafc', // Change this
  },
});
```

### Add New Tab
1. Create a new screen file
2. Import in AppNavigator.tsx
3. Add to Tab.Navigator

### Modify API Endpoints
Edit `src/services/generalService.ts`:
```typescript
export const fetchCourses = async () => {
  const response = await apiClient.get('course/');
  // Your API endpoint
};
```

---

## 🐛 Troubleshooting

### App Crashes
- Check logcat: `adb logcat`
- Verify backend is running
- Clear cache: `npm cache clean --force`

### Navigation Not Working
- Restart dev server
- Clear app data on device
- Check AppNavigator.tsx imports

### API Errors
- Verify backend URL in `apiClient.ts`
- Check network connectivity
- Review API response format

### Build Errors
```bash
# Clear everything and reinstall
rm -rf node_modules package-lock.json
npm install
npm start
```

---

## 📊 API Integration Examples

### Fetch Courses
```typescript
import { fetchCourses } from '../services/courseService';

const courses = await fetchCourses();
```

### Apply Coupon
```typescript
import { applyCoupon } from '../services/generalService';

const result = await applyCoupon('SAVE10', courseId);
```

### Submit MCQ
```typescript
import { submitMCQAnswers } from '../services/generalService';

const result = await submitMCQAnswers(answers, courseId);
```

---

## 🔐 Authentication Flow

```
1. User enters email & password
   ↓
2. LoginScreen calls POST /login/
   ↓
3. Backend returns access token
   ↓
4. Token stored in AsyncStorage
   ↓
5. Redirect to MainTabs
   ↓
6. All API calls include token in header
```

---

## 🚀 Deployment

### Before Publishing
- [ ] Test all 4 tabs
- [ ] Verify API connections
- [ ] Check loading states
- [ ] Test error scenarios
- [ ] Review UI on multiple devices

### Build for Production
```bash
# Android
cd android
./gradlew bundleRelease

# iOS
cd ios
xcodebuild -scheme learnetix -configuration Release
```

---

## 📚 Documentation Files

- `IMPLEMENTATION_GUIDE.md` - Complete feature list
- `FRONTEND_UPDATES.md` - Detailed changes
- `README.md` - Original project info

---

## 💡 Tips

1. **Use hot reload** - Changes appear instantly
2. **Check console** - `adb logcat` for Android logs
3. **Test on device** - Emulators may be slow
4. **Keep API updated** - Backend changes require frontend updates
5. **Use TypeScript** - Catch errors early

---

## 🆘 Need Help?

1. Check the documentation files
2. Review generalService.ts for API examples
3. Look at screen implementations
4. Check React Navigation docs
5. Debug with `console.log()`

---

## 🎉 You're All Set!

Your app is ready to go. Start the dev server and enjoy the new 4-tab interface!

```bash
npm start
npm run android  # or npm run ios
```

**Happy building! 🚀**

---

**Version**: 2.0.0  
**Status**: Ready to Deploy  
**Last Updated**: May 7, 2026
