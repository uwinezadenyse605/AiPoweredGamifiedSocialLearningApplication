package com.data.ai.aiquizapp.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "users")
data class UserEntity(
    @PrimaryKey val userId: String,
    val username: String,
    val totalPoints: Int,
    val currentLevel: Int
)
