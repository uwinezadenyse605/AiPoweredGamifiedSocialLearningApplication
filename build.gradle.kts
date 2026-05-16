// Top-level build file where you can add configuration options common to all subprojects/modules.
buildscript {
    configurations.all {
        resolutionStrategy {
            force("org.jetbrains:annotations:23.0.0")
        }
    }
}

plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.kotlin.symbol.processing) apply false
    id("com.google.gms.google-services") version "4.4.4" apply false
}