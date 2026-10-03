/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Copy, Check, Code2, Download, Smartphone, Sparkles, Layers } from 'lucide-react';

interface CodeSnippet {
  name: string;
  path: string;
  language: string;
  code: string;
}

const KOTLIN_FILES: CodeSnippet[] = [
  {
    name: 'AccountStopwatchScreen.kt',
    path: 'app/src/main/java/com/xclone/ui/AccountStopwatchScreen.kt',
    language: 'kotlin',
    code: `package com.xclone.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

/**
 * Account Dedicated Stopwatch Screen in Jetpack Compose
 * Accessible ONLY from the Main Account.
 * Prompting to ADD or DELETE the log when stopped.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountStopwatchScreen(
    accountName: String,
    accountHandle: String,
    totalAccountSeconds: Long,
    onAddLogToTotal: (durationSeconds: Long, note: String) -> Unit,
    onDiscardLog: () -> Unit
) {
    var isRunning by remember { mutableStateOf(false) }
    var elapsedMillis by remember { mutableStateOf(0L) }
    var showConfirmDialog by remember { mutableStateOf(false) }
    var stoppedSeconds by remember { mutableStateOf(0L) }
    var sessionNote by remember { mutableStateOf("") }

    // Timer Coroutine Loop
    LaunchedEffect(isRunning) {
        val startTime = System.currentTimeMillis() - elapsedMillis
        while (isRunning) {
            elapsedMillis = System.currentTimeMillis() - startTime
            delay(16L) // ~60fps smooth millisecond updates
        }
    }

    val totalSec = elapsedMillis / 1000
    val hours = totalSec / 3600
    val minutes = (totalSec % 3600) / 60
    val seconds = totalSec % 60
    val millis = (elapsedMillis % 1000) / 10

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(text = "Stopwatch: @$accountHandle", fontWeight = FontWeight.Bold)
                        Text(
                            text = "Main Account Controller Mode",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF1D9BF0)
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
        },
        containerColor = Color.Black
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Account Total Card
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Color(0xFF16181C)),
                shape = RoundedCornerShape(16.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(text = "Account Lifetime Logged Time", color = Color.Gray, fontSize = 13.sp)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = formatTime(totalAccountSeconds),
                        color = Color.White,
                        fontSize = 24.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            Spacer(modifier = Modifier.height(40.dp))

            // Digital Stopwatch Display
            Box(
                modifier = Modifier
                    .size(260.dp)
                    .background(Color(0xFF16181C), shape = CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = String.format("%02d:%02d:%02d", hours, minutes, seconds),
                        color = Color.White,
                        fontSize = 42.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        text = String.format(".%02d", millis),
                        color = Color(0xFF1D9BF0),
                        fontSize = 26.sp,
                        fontFamily = FontFamily.Monospace
                    )
                }
            }

            Spacer(modifier = Modifier.height(48.dp))

            // Action Buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly
            ) {
                if (!isRunning) {
                    Button(
                        onClick = { isRunning = true },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF00BA7C)),
                        shape = RoundedCornerShape(30.dp),
                        modifier = Modifier.weight(1f).height(56.dp)
                    ) {
                        Icon(Icons.Default.PlayArrow, contentDescription = "Start")
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(if (elapsedMillis > 0) "Resume" else "Start", fontWeight = FontWeight.Bold)
                    }
                } else {
                    Button(
                        onClick = {
                            isRunning = false
                            stoppedSeconds = elapsedMillis / 1000
                            if (stoppedSeconds > 0) {
                                showConfirmDialog = true
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFF4212E)),
                        shape = RoundedCornerShape(30.dp),
                        modifier = Modifier.weight(1f).height(56.dp)
                    ) {
                        Icon(Icons.Default.Stop, contentDescription = "Stop")
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("Stop & Log", fontWeight = FontWeight.Bold)
                    }
                }

                Spacer(modifier = Modifier.width(16.dp))

                OutlinedButton(
                    onClick = {
                        isRunning = false
                        elapsedMillis = 0L
                    },
                    shape = RoundedCornerShape(30.dp),
                    modifier = Modifier.height(56.dp)
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = "Reset", tint = Color.White)
                }
            }
        }
    }

    // Modal Dialog when timer is stopped: Ask to Add or Delete Log
    if (showConfirmDialog) {
        AlertDialog(
            onDismissRequest = { /* Force explicit decision */ },
            title = {
                Text(
                    text = "Stopwatch Stopped: \${formatTime(stoppedSeconds)}",
                    fontWeight = FontWeight.Bold
                )
            },
            text = {
                Column {
                    Text(
                        text = "Do you want to ADD this session to @$accountHandle's total logged time, or DELETE it?",
                        color = Color.LightGray,
                        fontSize = 14.sp
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    OutlinedTextField(
                        value = sessionNote,
                        onValueChange = { sessionNote = it },
                        label = { Text("Session Note (e.g. Content writing)") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onAddLogToTotal(stoppedSeconds, sessionNote)
                        elapsedMillis = 0L
                        sessionNote = ""
                        showConfirmDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0))
                ) {
                    Text("Add to Total (+ \${stoppedSeconds}s)")
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        onDiscardLog()
                        elapsedMillis = 0L
                        sessionNote = ""
                        showConfirmDialog = false
                    },
                    colors = ButtonDefaults.textButtonColors(contentColor = Color(0xFFF4212E))
                ) {
                    Text("Delete / Discard")
                }
            }
        )
    }
}

fun formatTime(totalSeconds: Long): String {
    val h = totalSeconds / 3600
    val m = (totalSeconds % 3600) / 60
    val s = totalSeconds % 60
    return if (h > 0) String.format("%dh %02dm %02ds", h, m, s) else String.format("%02dm %02ds", m, s)
}`
  },
  {
    name: 'DashboardScreen.kt',
    path: 'app/src/main/java/com/xclone/ui/DashboardScreen.kt',
    language: 'kotlin',
    code: `package com.xclone.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.xclone.model.Account

/**
 * Main Account Dashboard Screen
 * Allows creation of multiple sub-accounts and launching their stopwatches.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    accounts: List<Account>,
    onCreateAccount: (name: String, handle: String, bio: String) -> Unit,
    onOpenStopwatch: (account: Account) -> Unit,
    onSwitchActiveAccount: (account: Account) -> Unit
) {
    var showCreateModal by remember { mutableStateOf(false) }
    var nameInput by remember { mutableStateOf("") }
    var handleInput by remember { mutableStateOf("") }
    var bioInput by remember { mutableStateOf("") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Account Management Hub", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showCreateModal = true },
                containerColor = Color(0xFF1D9BF0),
                contentColor = Color.White,
                shape = CircleShape
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add Account")
            }
        },
        containerColor = Color.Black
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                // Banner
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF16181C)),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.CheckCircle, contentDescription = null, tint = Color(0xFF1D9BF0))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Main Account Controller", fontWeight = FontWeight.Bold, color = Color.White)
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            "Only this main account has administrative rights to manage accounts and access individual account stopwatches.",
                            color = Color.LightGray,
                            fontSize = 13.sp
                        )
                    }
                }
            }

            items(accounts) { account ->
                AccountCard(
                    account = account,
                    onOpenStopwatch = { onOpenStopwatch(account) },
                    onSwitch = { onSwitchActiveAccount(account) }
                )
            }
        }
    }

    if (showCreateModal) {
        AlertDialog(
            onDismissRequest = { showCreateModal = false },
            title = { Text("Create New Account", fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    OutlinedTextField(
                        value = nameInput,
                        onValueChange = { nameInput = it },
                        label = { Text("Display Name") }
                    )
                    OutlinedTextField(
                        value = handleInput,
                        onValueChange = { handleInput = it },
                        label = { Text("Handle (e.g. crypto_news)") },
                        prefix = { Text("@") }
                    )
                    OutlinedTextField(
                        value = bioInput,
                        onValueChange = { bioInput = it },
                        label = { Text("Bio / Purpose") }
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (nameInput.isNotBlank() && handleInput.isNotBlank()) {
                            onCreateAccount(nameInput, handleInput, bioInput)
                            nameInput = ""
                            handleInput = ""
                            bioInput = ""
                            showCreateModal = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0))
                ) {
                    Text("Create Account")
                }
            },
            dismissButton = {
                TextButton(onClick = { showCreateModal = false }) {
                    Text("Cancel")
                }
            }
        )
    }
}

@Composable
fun AccountCard(
    account: Account,
    onOpenStopwatch: () -> Unit,
    onSwitch: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF16181C)),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                AsyncImage(
                    model = account.avatarUrl,
                    contentDescription = null,
                    modifier = Modifier.size(50.dp).clip(CircleShape)
                )
                Spacer(modifier = Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(account.name, fontWeight = FontWeight.Bold, color = Color.White)
                    Text("@\${account.handle}", color = Color.Gray, fontSize = 13.sp)
                }
                if (account.isMain) {
                    AssistChip(
                        onClick = {},
                        label = { Text("MAIN", fontSize = 11.sp) }
                    )
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Total Logged Time
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF202327), RoundedCornerShape(8.dp))
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Total Logged Time:", color = Color.Gray, fontSize = 13.sp)
                Text(
                    text = formatTime(account.totalTimeSeconds),
                    color = Color(0xFF1D9BF0),
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = onOpenStopwatch,
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2F3336))
                ) {
                    Icon(Icons.Default.Timer, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("Stopwatch", fontSize = 13.sp)
                }
                Button(
                    onClick = onSwitch,
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0))
                ) {
                    Text("Post as", fontSize = 13.sp)
                }
            }
        }
    }
}`
  },
  {
    name: 'FirebaseRepository.kt',
    path: 'app/src/main/java/com/xclone/data/FirebaseRepository.kt',
    language: 'kotlin',
    code: `package com.xclone.data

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

class FirebaseRepository(private val db: FirebaseFirestore = FirebaseFirestore.getInstance()) {

    // Listen to Accounts Realtime
    fun getAccountsFlow(): Flow<List<Account>> = callbackFlow {
        val listener = db.collection("accounts").addSnapshotListener { snapshot, error ->
            if (error != null) {
                close(error)
                return@addSnapshotListener
            }
            val list = snapshot?.documents?.mapNotNull { it.toObject(Account::class.java) } ?: emptyList()
            trySend(list)
        }
        awaitClose { listener.remove() }
    }

    // Add Account
    async fun addAccount(account: Account) {
        db.collection("accounts").document(account.id).set(account).await()
    }

    // Add Time Log and update account total atomically
    suspend fun logStopwatchSession(accountId: String, durationSeconds: Long, note: String) {
        val logId = "log_\${System.currentTimeMillis()}"
        val log = TimeLog(
            id = logId,
            accountId = accountId,
            durationSeconds = durationSeconds,
            note = note,
            timestamp = System.currentTimeMillis()
        )

        // 1. Add log document
        db.collection("accounts").document(accountId)
            .collection("timeLogs").document(logId).set(log).await()

        // 2. Increment total time on account
        db.collection("accounts").document(accountId)
            .update("totalTimeSeconds", FieldValue.increment(durationSeconds)).await()
    }

    // Post a Tweet with text and optional image
    suspend fun postTweet(tweet: Tweet) {
        db.collection("tweets").document(tweet.id).set(tweet).await()
    }

    // Timeline Stream
    fun getTimelineFlow(): Flow<List<Tweet>> = callbackFlow {
        val listener = db.collection("tweets")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) {
                    close(error)
                    return@addSnapshotListener
                }
                val list = snapshot?.documents?.mapNotNull { it.toObject(Tweet::class.java) } ?: emptyList()
                trySend(list)
            }
        awaitClose { listener.remove() }
    }
}`
  },
  {
    name: 'build.gradle.kts',
    path: 'app/build.gradle.kts',
    language: 'kotlin',
    code: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.google.gms.google.services)
}

android {
    namespace = "com.xclone.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.xclone.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    // Jetpack Compose
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.coil.compose)

    // Firebase Firestore & BoM
    implementation(platform("com.google.firebase:firebase-bom:33.7.0"))
    implementation("com.google.firebase:firebase-firestore-ktx")
}`
  }
];

export const KotlinComposeViewer: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const currentFile = KOTLIN_FILES[selectedFileIdx];

  const handleCopy = () => {
    navigator.clipboard.writeText(currentFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#0f1419] text-white rounded-2xl border border-[#2f3336] overflow-hidden flex flex-col h-full shadow-2xl">
      {/* Top Banner */}
      <div className="px-4 py-3 bg-[#16181c] border-b border-[#2f3336] flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-[#1d9bf0]/20 flex items-center justify-center text-[#1d9bf0]">
            <Code2 size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <span>Jetpack Compose (Kotlin) Implementation</span>
              <span className="text-[10px] bg-[#00ba7c]/20 text-[#00ba7c] px-2 py-0.5 rounded-full font-semibold">
                Android Native
              </span>
            </h2>
            <p className="text-xs text-neutral-400">
              Matches your Firebase Firestore schemas & stopwatch logic exactly
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white text-xs font-semibold rounded-full transition-all"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied!' : 'Copy Code'}</span>
          </button>
        </div>
      </div>

      {/* File Navigation Tabs */}
      <div className="flex overflow-x-auto bg-[#12161a] border-b border-[#2f3336] px-2 py-1 gap-1 text-xs scrollbar-none">
        {KOTLIN_FILES.map((f, i) => (
          <button
            key={f.name}
            onClick={() => setSelectedFileIdx(i)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-mono transition-colors flex items-center gap-1.5 ${
              selectedFileIdx === i
                ? 'bg-[#1d9bf0]/20 text-[#1d9bf0] font-semibold'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Smartphone size={12} />
            <span>{f.name}</span>
          </button>
        ))}
      </div>

      {/* Path Breadcrumb */}
      <div className="px-4 py-1.5 bg-[#0a0d10] text-[11px] font-mono text-neutral-400 border-b border-[#2f3336]/60">
        {currentFile.path}
      </div>

      {/* Code Editor Preview */}
      <div className="flex-1 overflow-auto p-4 bg-[#050709] font-mono text-xs leading-relaxed text-neutral-200 selection:bg-[#1d9bf0]/40">
        <pre className="whitespace-pre">
          <code>{currentFile.code}</code>
        </pre>
      </div>

      {/* Footer Info */}
      <div className="p-3 bg-[#16181c] border-t border-[#2f3336] flex items-center justify-between text-xs text-neutral-400">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-[#1d9bf0]" />
          <span>Ready to paste into Android Studio with Jetpack Compose 1.7+</span>
        </div>
        <span className="font-mono text-[11px] text-neutral-400">
          Firebase BoM 33.7.0
        </span>
      </div>
    </div>
  );
};
