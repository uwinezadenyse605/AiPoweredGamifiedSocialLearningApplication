package com.data.ai.aiquizapp.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.data.ai.aiquizapp.BuildConfig
import com.data.ai.aiquizapp.data.model.AdminAppSettings
import com.data.ai.aiquizapp.data.remote.Article
import com.data.ai.aiquizapp.data.remote.NewsRetrofitInstance
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class NewsViewModel : ViewModel() {

    private val apiKey = BuildConfig.NEWS_API_KEY
    private val db = FirebaseFirestore.getInstance()

    private val _articles = MutableStateFlow<List<Article>>(emptyList())
    val articles: StateFlow<List<Article>> = _articles.asStateFlow()

    private val _isLoading = MutableStateFlow(true)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    init {
        fetchCyberNews()
    }

    private fun fetchCyberNews() {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val settings = try {
                    val snapshot = db.collection("admin").document("settings").get().await()
                    snapshot.toObject(AdminAppSettings::class.java) ?: AdminAppSettings()
                } catch (e: Exception) {
                    Log.w("NewsViewModel", "Failed to fetch admin settings, using defaults", e)
                    AdminAppSettings()
                }

                val mode = settings.newsMode.lowercase()
                val maxArticles = settings.newsMaxArticles.coerceIn(5, 50)

                val fetchedArticles: List<Article> = when (mode) {
                    "local" -> {
                        NewsRetrofitInstance.api
                            .searchNews(query = "cybercrime AND Rwanda", apiKey = apiKey)
                            .body()?.articles ?: emptyList()
                    }

                    "global" -> {
                        NewsRetrofitInstance.api
                            .searchNews(query = "cybercrime OR cybersecurity", apiKey = apiKey)
                            .body()?.articles ?: emptyList()
                    }

                    else -> {
                        var local = NewsRetrofitInstance.api
                            .searchNews(query = "cybercrime AND Rwanda", apiKey = apiKey)
                            .body()?.articles ?: emptyList()

                        if (local.isEmpty()) {
                            Log.d("NewsViewModel", "No local news found, fetching global news.")
                            local = NewsRetrofitInstance.api
                                .searchNews(query = "cybercrime OR cybersecurity", apiKey = apiKey)
                                .body()?.articles ?: emptyList()
                        }
                        local
                    }
                }

                _articles.value = fetchedArticles
                    .filter { it.title != "[Removed]" && it.title != null }
                    .distinctBy { it.title }
                    .take(maxArticles)

            } catch (e: Exception) {
                Log.e("NewsViewModel", "Failed to fetch news", e)
            } finally {
                _isLoading.value = false
            }
        }
    }
}