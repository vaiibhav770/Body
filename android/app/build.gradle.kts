plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.upgrated.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.upgrated.app"
        minSdk = 26
        targetSdk = 34
        versionCode = 4
        versionName = "1.3.0"
    }

    val keystorePath = System.getenv("ASCEND_KEYSTORE_PATH")
    val resolvedKeystore = if (!keystorePath.isNullOrBlank()) rootProject.file(keystorePath) else null
    val hasReleaseKey = resolvedKeystore != null && resolvedKeystore.exists()

    signingConfigs {
        if (hasReleaseKey && resolvedKeystore != null) {
            create("release") {
                storeFile = resolvedKeystore
                storePassword = System.getenv("ASCEND_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS") ?: System.getenv("ASCEND_KEY_ALIAS")
                keyPassword = System.getenv("ASCEND_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (hasReleaseKey) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
        debug {
            applicationIdSuffix = ""
            if (hasReleaseKey) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
