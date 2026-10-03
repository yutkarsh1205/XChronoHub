package com.xclone.data

import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import com.xclone.model.Account
import com.xclone.model.TimeLog
import com.xclone.model.Tweet
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await

class FirebaseRepository(
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()
) {
    private val accountsCollection = db.collection("accounts")
    private val tweetsCollection = db.collection("tweets")

    /**
     * Real-time stream of all accounts, sorted with Main Account first
     */
    fun getAccountsFlow(): Flow<List<Account>> = callbackFlow {
        val listener = accountsCollection.addSnapshotListener { snapshot, error ->
            if (error != null) {
                close(error)
                return@addSnapshotListener
            }
            val accounts = snapshot?.documents?.mapNotNull { doc ->
                doc.toObject(Account::class.java)?.copy(id = doc.id)
            }?.sortedByDescending { it.isMain } ?: emptyList()

            trySend(accounts)
        }
        awaitClose { listener.remove() }
    }

    /**
     * Real-time stream of tweets ordered newest first
     */
    fun getTweetsFlow(): Flow<List<Tweet>> = callbackFlow {
        val listener = tweetsCollection
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    close(error)
                    return@addSnapshotListener
                }
                val tweets = snapshot?.documents?.mapNotNull { doc ->
                    doc.toObject(Tweet::class.java)?.copy(id = doc.id)
                } ?: emptyList()

                trySend(tweets)
            }
        awaitClose { listener.remove() }
    }

    /**
     * Real-time stream of stopwatch time logs for a specific account
     */
    fun getAccountTimeLogsFlow(accountId: String): Flow<List<TimeLog>> = callbackFlow {
        val listener = accountsCollection.document(accountId)
            .collection("timeLogs")
            .orderBy("timestamp", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    close(error)
                    return@addSnapshotListener
                }
                val logs = snapshot?.documents?.mapNotNull { doc ->
                    doc.toObject(TimeLog::class.java)?.copy(id = doc.id)
                } ?: emptyList()

                trySend(logs)
            }
        awaitClose { listener.remove() }
    }

    /**
     * Create a new account
     */
    suspend fun createAccount(account: Account) {
        val docId = if (account.id.isNotBlank()) account.id else accountsCollection.document().id
        accountsCollection.document(docId).set(account.copy(id = docId)).await()
    }

    /**
     * Atomic stopwatch session logging:
     * 1. Inserts TimeLog document into accounts/{accountId}/timeLogs
     * 2. Atomically increments totalTimeSeconds on accounts/{accountId}
     */
    suspend fun logStopwatchSession(
        accountId: String,
        durationSeconds: Long,
        note: String
    ): String {
        val logRef = accountsCollection.document(accountId).collection("timeLogs").document()
        val logId = logRef.id
        val timeLog = TimeLog(
            id = logId,
            accountId = accountId,
            durationSeconds = durationSeconds,
            note = note,
            timestamp = java.time.Instant.now().toString()
        )

        // Run batch or sequential writes
        val accountRef = accountsCollection.document(accountId)
        val batch = db.batch()
        batch.set(logRef, timeLog)
        batch.update(accountRef, "totalTimeSeconds", FieldValue.increment(durationSeconds))
        batch.commit().await()

        return logId
    }

    /**
     * Delete an existing time log and deduct from account's total time
     */
    suspend fun deleteTimeLog(accountId: String, logId: String, durationSeconds: Long) {
        val logRef = accountsCollection.document(accountId).collection("timeLogs").document(logId)
        val accountRef = accountsCollection.document(accountId)

        val batch = db.batch()
        batch.delete(logRef)
        batch.update(accountRef, "totalTimeSeconds", FieldValue.increment(-durationSeconds))
        batch.commit().await()
    }

    /**
     * Publish a new tweet
     */
    suspend fun postTweet(tweet: Tweet) {
        val docId = if (tweet.id.isNotBlank()) tweet.id else tweetsCollection.document().id
        tweetsCollection.document(docId).set(tweet.copy(id = docId)).await()
    }

    /**
     * Like / Unlike tweet
     */
    suspend fun toggleLike(tweetId: String, increment: Long) {
        tweetsCollection.document(tweetId)
            .update("likes", FieldValue.increment(increment)).await()
    }

    /**
     * Retweet
     */
    suspend fun toggleRetweet(tweetId: String, increment: Long) {
        tweetsCollection.document(tweetId)
            .update("retweets", FieldValue.increment(increment)).await()
    }

    /**
     * Delete tweet
     */
    suspend fun deleteTweet(tweetId: String) {
        tweetsCollection.document(tweetId).delete().await()
    }
}
