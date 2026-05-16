package com.data.ai.aiquizapp.data.remote

import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.GET
import retrofit2.http.Query

// news api 1: https://newsapi.org/
// news api 2: https://gnews.io/
// news api 3: https://newsdata.io/

//data class NewsResponse(val status: String, val totalResults: Int, val articles: List<Article>?)
data class NewsResponse(
    val totalArticles: Int,
    val articles: List<Article>?
)

data class Article(
    val title: String?,
    val description: String?,
    val url: String?,
//    val urlToImage: String?,
    val image: String?,
    val source: NewsSource?
)

data class NewsSource(
    val name: String?
)

//// For news api 1:
//interface NewsApiService {
//    @GET("v2/everything")
//    suspend fun searchNews(
//        @Query("q") query: String,
//        @Query("sortBy") sortBy: String = "publishedAt",
//        @Query("language") language: String = "en",
//        @Query("apiKey") apiKey: String
//    ): Response<NewsResponse>
//}
//
//object NewsRetrofitInstance {
//    val api: NewsApiService by lazy {
//        Retrofit.Builder()
//            .baseUrl("https://newsapi.org/")
//            .addConverterFactory(GsonConverterFactory.create())
//            .build()
//            .create(NewsApiService::class.java)
//    }
//}

// For news api 2:
interface NewsApiService {
    @GET("api/v4/search")
    suspend fun searchNews(
        @Query("q") query: String,
        @Query("lang") language: String = "en",
        @Query("max") maxResults: Int = 20,
        @Query("apikey") apiKey: String
    ): Response<NewsResponse>
}

object NewsRetrofitInstance {
    val api: NewsApiService by lazy {
        Retrofit.Builder()
            .baseUrl("https://gnews.io/")
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(NewsApiService::class.java)
    }
}

//
//// For news api 3:
//interface NewsApiService {
//    // NewsData uses the "api/1/latest" endpoint
//    @GET("api/1/latest")
//    suspend fun searchNews(
//        @Query("q") query: String,
//        @Query("language") language: String = "en",
//        @Query("apikey") apiKey: String
//    ): Response<NewsResponse>
//}
//
//object NewsRetrofitInstance {
//    val api: NewsApiService by lazy {
//        Retrofit.Builder()
//            // The NewsData Base URL
//            .baseUrl("https://newsdata.io/")
//            .addConverterFactory(GsonConverterFactory.create())
//            .build()
//            .create(NewsApiService::class.java)
//    }
//}
//
//// NOTE FOR NEWSDATA: Their JSON response structure is slightly different.
//// You would update your data classes at the top of the file to match theirs:
//data class NewsResponse(val status: String, val totalResults: Int, val results: List<Article>?) // They use 'results' instead of 'articles'
//data class Article(val title: String?, val description: String?, val link: String?, val image_url: String?, val source_id: String?) // Different variable names