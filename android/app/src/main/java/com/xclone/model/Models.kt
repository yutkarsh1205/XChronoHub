package com.xclone.model

import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties

/**
 * Account Model
 */
@IgnoreExtraProperties
data class Account(
    @DocumentId
    val id: String = "",
    val name: String = "",
    val handle: String = "",
    val avatarUrl: String = "",
    val bio: String = "",
    val isMain: Boolean = false,
    val totalTimeSeconds: Long = 0L,
    val createdAt: String = "",
    val verified: Boolean = false
)

/**
 * Stopwatch Time Log Model
 */
@IgnoreExtraProperties
data class TimeLog(
    @DocumentId
    val id: String = "",
    val accountId: String = "",
    val durationSeconds: Long = 0L,
    val note: String = "",
    val timestamp: String = ""
)

/**
 * Tweet Post Model
 */
@IgnoreExtraProperties
data class Tweet(
    @DocumentId
    val id: String = "",
    val accountId: String = "",
    val accountName: String = "",
    val accountHandle: String = "",
    val accountAvatar: String = "",
    val content: String = "",
    val imageUrl: String? = null,
    val likes: Long = 0L,
    val retweets: Long = 0L,
    val createdAt: String = ""
)
