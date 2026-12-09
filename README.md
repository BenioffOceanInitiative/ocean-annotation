# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/eb1aa5af-2914-4a55-9974-d63c22ccccc6

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/eb1aa5af-2914-4a55-9974-d63c22ccccc6) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Capacitor (native Android app)

## Building the Android app

The web app is wrapped as a native Android app with [Capacitor](https://capacitorjs.com/). The native project lives in `android/`, and the Capacitor settings (app ID `com.ai4ocean.app`, web folder `dist`) are in `capacitor.config.ts`.

### One-time setup

1. Install [Android Studio](https://developer.android.com/studio) and open it once. Its setup wizard downloads the Android SDK to `~/Library/Android/sdk` (macOS).
2. Point your shell at the SDK and at Android Studio's bundled JDK. On macOS with zsh, add this to `~/.zshrc`, then open a new terminal:

   ```sh
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator"
   ```

3. Install the project's dependencies with `npm i`, which includes the Capacitor packages.
4. Check the setup:

   ```sh
   npx cap doctor android   # should end with "Android looking great!"
   ```

### Build and run

After any change to the web app, rebuild it and copy it into the Android project:

```sh
npm run build            # or: ionic build (runs the ionic:build script)
npx cap sync android     # copies dist/ into android/ and updates native plugins
```

Then either:

- open the project in Android Studio with `npx cap open android` and run it on an emulator or a connected device, or
- build a debug APK from the command line:

  ```sh
  cd android && ./gradlew assembleDebug
  # output: android/app/build/outputs/apk/debug/app-debug.apk
  ```

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/eb1aa5af-2914-4a55-9974-d63c22ccccc6) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/tips-tricks/custom-domain#step-by-step-guide)
