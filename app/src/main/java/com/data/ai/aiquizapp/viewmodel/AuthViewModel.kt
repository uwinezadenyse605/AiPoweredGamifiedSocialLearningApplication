package com.data.ai.aiquizapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.UserProfileChangeRequest
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class AuthViewModel : ViewModel() {

    private val auth = FirebaseAuth.getInstance()
    private val db = FirebaseFirestore.getInstance()

    private val _authState = MutableStateFlow<AuthState>(AuthState.Idle)
    val authState: StateFlow<AuthState> = _authState.asStateFlow()

    val isUserLoggedIn: Boolean
        get() = auth.currentUser != null

    fun loginUser(email: String, pass: String) {
        if (email.isBlank() || pass.isBlank()) {
            _authState.value = AuthState.Error("Email and password cannot be empty.")
            return
        }

        _authState.value = AuthState.Loading
        viewModelScope.launch {
            try {
                auth.signInWithEmailAndPassword(email.trim(), pass).await()
                _authState.value = AuthState.Success("Welcome back!")
            } catch (e: Exception) {
                _authState.value = AuthState.Error(e.localizedMessage ?: "Login failed. Try again.")
            }
        }
    }

    fun registerUser(email: String, pass: String, username: String) {
        if (email.isBlank() || pass.isBlank() || username.isBlank()) {
            _authState.value = AuthState.Error("Please fill out all fields.")
            return
        }

        _authState.value = AuthState.Loading
        viewModelScope.launch {
            try {
                val result = auth.createUserWithEmailAndPassword(email.trim(), pass).await()

                val profileUpdates = UserProfileChangeRequest.Builder()
                    .setDisplayName(username.trim())
                    .build()
                result.user?.updateProfile(profileUpdates)?.await()

                val userId = result.user?.uid ?: throw IllegalStateException("User registration failed.")
                initializeUserDocument(userId, email.trim(), username.trim())

                _authState.value = AuthState.Success("Account created successfully!")
            } catch (e: Exception) {
                _authState.value = AuthState.Error(e.localizedMessage ?: "Registration failed.")
            }
        }
    }

    private suspend fun initializeUserDocument(userId: String, email: String, username: String) {
        val userDocument = mapOf(
            "userId" to userId,
            "email" to email,
            "username" to username,
            "fullName" to username,
            "phoneNumber" to "",
            "gender" to "",
            "dob" to "",
            "profileImageUrl" to "",
            "totalPoints" to 0L,
            "currentLevel" to 1,
            "categoryPoints.Health" to 0L,
            "categoryPoints.Wellness" to 0L,
            "categoryPoints.Cyber-crime" to 0L,
            "recommendedDifficulty" to "EASY",
            "isSuspended" to false,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )

        db.collection("users")
            .document(userId)
            .set(userDocument, SetOptions.merge())
            .await()
    }

    fun resetPassword(email: String) {
        if (email.isBlank()) {
            _authState.value = AuthState.Error("Please enter your email address first.")
            return
        }

        _authState.value = AuthState.Loading
        viewModelScope.launch {
            try {
                auth.sendPasswordResetEmail(email.trim()).await()
                _authState.value = AuthState.Success("Password reset email sent! Check your inbox.")
            } catch (e: Exception) {
                _authState.value = AuthState.Error(e.localizedMessage ?: "Failed to send reset email.")
            }
        }
    }

    fun resetState() {
        _authState.value = AuthState.Idle
    }
}