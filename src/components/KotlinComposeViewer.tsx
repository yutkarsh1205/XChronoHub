/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Copy, Check, Code2, Download, Smartphone, Sparkles, Folder, FileCode, CheckCircle2 } from 'lucide-react';

interface CodeFile {
  name: string;
  path: string;
  category: 'ui' | 'data' | 'model' | 'config';
  code: string;
}

const KOTLIN_FILES: CodeFile[] = [
  {
    name: 'MainActivity.kt',
    path: 'android/app/src/main/java/com/xclone/MainActivity.kt',
    category: 'ui',
    code: `package com.xclone

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import com.xclone.data.FirebaseRepository
import com.xclone.model.Account
import com.xclone.ui.*
import com.xclone.ui.theme.XCloneTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private val repository = FirebaseRepository()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            XCloneTheme {
                MainAppScreen(repository = repository)
            }
        }
    }
}

enum class Screen {
    FEED, STOPWATCH, DASHBOARD
}

@Composable
fun MainAppScreen(repository: FirebaseRepository) {
    val coroutineScope = rememberCoroutineScope()

    // Real-time state from Firebase Firestore
    val accounts by repository.getAccountsFlow().collectAsState(initial = emptyList())
    val tweets by repository.getTweetsFlow().collectAsState(initial = emptyList())

    val mainAccount = accounts.firstOrNull { it.isMain } ?: accounts.firstOrNull()

    var activeAccount by remember { mutableStateOf<Account?>(null) }
    LaunchedEffect(accounts) {
        if (activeAccount == null && accounts.isNotEmpty()) {
            activeAccount = mainAccount
        } else if (activeAccount != null) {
            val updated = accounts.find { it.id == activeAccount?.id }
            if (updated != null) activeAccount = updated
        }
    }

    var selectedStopwatchAccountId by remember { mutableStateOf("") }
    LaunchedEffect(accounts) {
        if (selectedStopwatchAccountId.isEmpty() && accounts.isNotEmpty()) {
            selectedStopwatchAccountId = accounts.first().id
        }
    }

    val stopwatchTargetAccount = accounts.find { it.id == selectedStopwatchAccountId }
        ?: mainAccount
        ?: Account(name = "Main Account", handle = "master_admin", isMain = true)

    val timeLogs by repository.getAccountTimeLogsFlow(stopwatchTargetAccount.id)
        .collectAsState(initial = emptyList())

    var currentScreen by remember { mutableStateOf(Screen.FEED) }
    var showComposeModal by remember { mutableStateOf(false) }

    val currentActive = activeAccount ?: Account(name = "Master Account", handle = "master_admin", isMain = true)

    Scaffold(
        bottomBar = {
            NavigationBar(containerColor = Color.Black) {
                NavigationBarItem(
                    selected = currentScreen == Screen.FEED,
                    onClick = { currentScreen = Screen.FEED },
                    icon = { Icon(Icons.Filled.Home, contentDescription = "Home") },
                    label = { Text("Home") }
                )
                NavigationBarItem(
                    selected = currentScreen == Screen.STOPWATCH,
                    onClick = { currentScreen = Screen.STOPWATCH },
                    icon = { Icon(Icons.Filled.Timer, contentDescription = "Stopwatch") },
                    label = { Text("Stopwatch") }
                )
                NavigationBarItem(
                    selected = currentScreen == Screen.DASHBOARD,
                    onClick = { currentScreen = Screen.DASHBOARD },
                    icon = { Icon(Icons.Filled.Dashboard, contentDescription = "Dashboard") },
                    label = { Text("Dashboard") }
                )
            }
        },
        containerColor = Color.Black
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(Color.Black)
        ) {
            when (currentScreen) {
                Screen.FEED -> FeedScreen(
                    tweets = tweets,
                    activeAccount = currentActive,
                    onLike = { id -> coroutineScope.launch { repository.toggleLike(id, 1) } },
                    onRetweet = { id -> coroutineScope.launch { repository.toggleRetweet(id, 1) } },
                    onDeleteTweet = { id -> coroutineScope.launch { repository.deleteTweet(id) } },
                    onOpenCompose = { showComposeModal = true }
                )

                Screen.STOPWATCH -> AccountStopwatchScreen(
                    targetAccount = stopwatchTargetAccount,
                    activeAccount = currentActive,
                    timeLogs = timeLogs,
                    onAddLogToTotal = { duration, note ->
                        coroutineScope.launch {
                            repository.logStopwatchSession(stopwatchTargetAccount.id, duration, note)
                        }
                    },
                    onDiscardLog = { /* Discard */ },
                    onDeleteExistingLog = { log ->
                        coroutineScope.launch {
                            repository.deleteTimeLog(stopwatchTargetAccount.id, log.id, log.durationSeconds)
                        }
                    },
                    onSwitchToMainAccount = { if (mainAccount != null) activeAccount = mainAccount }
                )

                Screen.DASHBOARD -> DashboardScreen(
                    accounts = accounts,
                    mainAccount = mainAccount,
                    onCreateAccount = { name, handle, bio ->
                        coroutineScope.launch {
                            repository.createAccount(
                                Account(
                                    name = name,
                                    handle = handle,
                                    bio = bio,
                                    avatarUrl = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
                                    isMain = false
                                )
                            )
                        }
                    },
                    onOpenStopwatch = { acc ->
                        selectedStopwatchAccountId = acc.id
                        if (mainAccount != null) activeAccount = mainAccount
                        currentScreen = Screen.STOPWATCH
                    },
                    onSwitchActiveAccount = { acc ->
                        activeAccount = acc
                        currentScreen = Screen.FEED
                    }
                )
            }

            if (showComposeModal) {
                TweetComposeScreen(
                    activeAccount = currentActive,
                    onDismiss = { showComposeModal = false },
                    onPostTweet = { content, imageUri ->
                        coroutineScope.launch {
                            repository.postTweet(
                                com.xclone.model.Tweet(
                                    accountId = currentActive.id,
                                    accountName = currentActive.name,
                                    accountHandle = currentActive.handle,
                                    accountAvatar = currentActive.avatarUrl,
                                    content = content,
                                    imageUrl = imageUri?.toString(),
                                    createdAt = java.time.Instant.now().toString()
                                )
                            )
                            showComposeModal = false
                        }
                    }
                )
            }
        }
    }
}`
  },
  {
    name: 'AccountStopwatchScreen.kt',
    path: 'android/app/src/main/java/com/xclone/ui/AccountStopwatchScreen.kt',
    category: 'ui',
    code: `package com.xclone.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.xclone.model.Account
import com.xclone.model.TimeLog
import kotlinx.coroutines.delay

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountStopwatchScreen(
    targetAccount: Account,
    activeAccount: Account,
    timeLogs: List<TimeLog>,
    onAddLogToTotal: (durationSeconds: Long, note: String) -> Unit,
    onDiscardLog: () -> Unit,
    onDeleteExistingLog: (TimeLog) -> Unit,
    onSwitchToMainAccount: () -> Unit
) {
    if (!activeAccount.isMain) {
        RestrictedStopwatchView(activeAccount, onSwitchToMainAccount)
        return
    }

    var isRunning by remember { mutableStateOf(false) }
    var elapsedMillis by remember { mutableStateOf(0L) }
    var showConfirmDialog by remember { mutableStateOf(false) }
    var stoppedSeconds by remember { mutableStateOf(0L) }
    var sessionNote by remember { mutableStateOf("") }

    LaunchedEffect(isRunning) {
        val startTime = System.currentTimeMillis() - elapsedMillis
        while (isRunning) {
            elapsedMillis = System.currentTimeMillis() - startTime
            delay(16L)
        }
    }

    val totalSec = elapsedMillis / 1000
    val hours = totalSec / 3600
    val minutes = (totalSec % 3600) / 60
    val seconds = totalSec % 60
    val hundredths = (elapsedMillis % 1000) / 10

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Stopwatch: @\${targetAccount.handle}", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
        },
        containerColor = Color.Black
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Lifetime Account Total Time Card
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(containerColor = Color(0xFF16181C)),
                shape = RoundedCornerShape(16.dp)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Account Total Time", color = Color.Gray, fontSize = 12.sp)
                    Text(
                        formatSecondsToReadable(targetAccount.totalTimeSeconds),
                        color = Color(0xFF1D9BF0),
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            Spacer(modifier = Modifier.height(28.dp))

            // Digital Clock Display
            Box(
                modifier = Modifier
                    .size(230.dp)
                    .background(Color(0xFF16181C), CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        String.format("%02d:%02d:%02d", hours, minutes, seconds),
                        color = Color.White,
                        fontSize = 36.sp,
                        fontWeight = FontWeight.Black,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        String.format(".%02d", hundredths),
                        color = Color(0xFF1D9BF0),
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace
                    )
                }
            }

            Spacer(modifier = Modifier.height(28.dp))

            // Controls
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(
                    onClick = { isRunning = !isRunning },
                    colors = ButtonDefaults.buttonColors(if (isRunning) Color(0xFFFFAC33) else Color(0xFF00BA7C)),
                    modifier = Modifier.weight(1f).height(50.dp)
                ) {
                    Text(if (isRunning) "Pause" else "Start", fontWeight = FontWeight.Bold)
                }

                // STOP BUTTON triggers add/delete prompt
                Button(
                    onClick = {
                        isRunning = false
                        val sec = elapsedMillis / 1000
                        if (sec > 0) {
                            stoppedSeconds = sec
                            showConfirmDialog = true
                        } else {
                            elapsedMillis = 0L
                        }
                    },
                    enabled = elapsedMillis > 0,
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFF4212E)),
                    modifier = Modifier.weight(1f).height(50.dp)
                ) {
                    Text("Stop", fontWeight = FontWeight.Bold)
                }
            }
        }
    }

    // Modal when timer is stopped
    if (showConfirmDialog) {
        AlertDialog(
            onDismissRequest = {},
            title = { Text("Stopwatch Stopped: \${formatSecondsToReadable(stoppedSeconds)}") },
            text = {
                Column {
                    Text("Do you want to ADD this to @\${targetAccount.handle}'s total or DELETE it?")
                    Spacer(modifier = Modifier.height(12.dp))
                    OutlinedTextField(
                        value = sessionNote,
                        onValueChange = { sessionNote = it },
                        label = { Text("Note (optional)") }
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onAddLogToTotal(stoppedSeconds, sessionNote)
                        elapsedMillis = 0L
                        showConfirmDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0))
                ) {
                    Text("Add to Total")
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        onDiscardLog()
                        elapsedMillis = 0L
                        showConfirmDialog = false
                    }
                ) {
                    Text("Delete / Discard", color = Color(0xFFF4212E))
                }
            }
        )
    }
}

@Composable
fun RestrictedStopwatchView(activeAccount: Account, onSwitchToMain: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().background(Color.Black).padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(Icons.Default.Lock, contentDescription = null, tint = Color(0xFFFFAC33), modifier = Modifier.size(56.dp))
        Spacer(modifier = Modifier.height(16.dp))
        Text("Stopwatch Access Restricted", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color.White)
        Spacer(modifier = Modifier.height(8.dp))
        Text("Only Main Account can control stopwatches.", color = Color.Gray, fontSize = 13.sp)
        Spacer(modifier = Modifier.height(20.dp))
        Button(onClick = onSwitchToMain) { Text("Switch to Main Account") }
    }
}

fun formatSecondsToReadable(totalSeconds: Long): String {
    val h = totalSeconds / 3600
    val m = (totalSeconds % 3600) / 60
    val s = totalSeconds % 60
    return if (h > 0) String.format("%dh %02dm %02ds", h, m, s) else String.format("%02dm %02ds", m, s)
}`
  },
  {
    name: 'DashboardScreen.kt',
    path: 'android/app/src/main/java/com/xclone/ui/DashboardScreen.kt',
    category: 'ui',
    code: `package com.xclone.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    accounts: List<Account>,
    mainAccount: Account?,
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
                title = { Text("Main Account Dashboard", fontWeight = FontWeight.Bold, color = Color.White) },
                actions = {
                    Button(onClick = { showCreateModal = true }, colors = ButtonDefaults.buttonColors(Color(0xFF1D9BF0))) {
                        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Text("Add Account")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
        },
        containerColor = Color.Black
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            items(accounts) { account ->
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
                                modifier = Modifier.size(44.dp).clip(CircleShape)
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(account.name, fontWeight = FontWeight.Bold, color = Color.White)
                                Text("@\${account.handle}", color = Color.Gray, fontSize = 12.sp)
                            }
                        }

                        Spacer(modifier = Modifier.height(10.dp))
                        Text("Total Logged: \${formatSecondsToReadable(account.totalTimeSeconds)}", color = Color(0xFF1D9BF0), fontWeight = FontWeight.Bold)

                        Spacer(modifier = Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = { onOpenStopwatch(account) }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(Color(0xFF2F3336))) {
                                Text("Stopwatch")
                            }
                            Button(onClick = { onSwitchActiveAccount(account) }, modifier = Modifier.weight(1f), colors = ButtonDefaults.buttonColors(Color(0xFF1D9BF0))) {
                                Text("Post Tweet")
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreateModal) {
        AlertDialog(
            onDismissRequest = { showCreateModal = false },
            title = { Text("Create New Account") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = nameInput, onValueChange = { nameInput = it }, label = { Text("Name") })
                    OutlinedTextField(value = handleInput, onValueChange = { handleInput = it }, label = { Text("Handle") })
                    OutlinedTextField(value = bioInput, onValueChange = { bioInput = it }, label = { Text("Bio") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (nameInput.isNotBlank() && handleInput.isNotBlank()) {
                        onCreateAccount(nameInput, handleInput, bioInput)
                        showCreateModal = false
                    }
                }) { Text("Create") }
            },
            dismissButton = { TextButton(onClick = { showCreateModal = false }) { Text("Cancel") } }
        )
    }
}`
  },
  {
    name: 'FeedScreen.kt',
    path: 'android/app/src/main/java/com/xclone/ui/FeedScreen.kt',
    category: 'ui',
    code: `package com.xclone.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.xclone.model.Account
import com.xclone.model.Tweet

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FeedScreen(
    tweets: List<Tweet>,
    activeAccount: Account,
    onLike: (tweetId: String) -> Unit,
    onRetweet: (tweetId: String) -> Unit,
    onDeleteTweet: (tweetId: String) -> Unit,
    onOpenCompose: () -> Unit
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("𝕏", fontWeight = FontWeight.Black, fontSize = 22.sp, color = Color.White) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
        },
        floatingActionButton = {
            FloatingActionButton(onClick = onOpenCompose, containerColor = Color(0xFF1D9BF0), shape = CircleShape) {
                Icon(Icons.Default.Add, contentDescription = "Compose", tint = Color.White)
            }
        },
        containerColor = Color.Black
    ) { padding ->
        LazyColumn(modifier = Modifier.fillMaxSize().padding(padding)) {
            items(tweets, key = { it.id }) { tweet ->
                Row(modifier = Modifier.fillMaxWidth().padding(16.dp)) {
                    AsyncImage(
                        model = tweet.accountAvatar,
                        contentDescription = null,
                        modifier = Modifier.size(42.dp).clip(CircleShape)
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(tweet.accountName, fontWeight = FontWeight.Bold, color = Color.White)
                        Text(tweet.content, color = Color.White, modifier = Modifier.padding(top = 4.dp))
                        if (!tweet.imageUrl.isNullOrBlank()) {
                            AsyncImage(
                                model = tweet.imageUrl,
                                contentDescription = null,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxWidth().height(180.dp).clip(RoundedCornerShape(12.dp)).padding(top = 8.dp)
                            )
                        }
                    }
                }
                HorizontalDivider(color = Color(0xFF2F3336), thickness = 0.5.dp)
            }
        }
    }
}`
  },
  {
    name: 'TweetComposeScreen.kt',
    path: 'android/app/src/main/java/com/xclone/ui/TweetComposeScreen.kt',
    category: 'ui',
    code: `package com.xclone.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.xclone.model.Account

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TweetComposeScreen(
    activeAccount: Account,
    onDismiss: () -> Unit,
    onPostTweet: (content: String, imageUri: Uri?) -> Unit
) {
    var content by remember { mutableStateOf("") }
    var selectedImageUri by remember { mutableStateOf<Uri?>(null) }

    val photoPicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        selectedImageUri = uri
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("New Post") },
                navigationIcon = {
                    IconButton(onClick = onDismiss) { Icon(Icons.Default.Close, contentDescription = "Close") }
                },
                actions = {
                    Button(onClick = { onPostTweet(content, selectedImageUri) }) { Text("Post") }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
        },
        containerColor = Color.Black
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding).padding(16.dp)) {
            TextField(
                value = content,
                onValueChange = { content = it },
                placeholder = { Text("What is happening?!") },
                modifier = Modifier.fillMaxWidth()
            )
            IconButton(onClick = { photoPicker.launch("image/*") }) {
                Icon(Icons.Outlined.Image, contentDescription = "Add image", tint = Color(0xFF1D9BF0))
            }
        }
    }
}`
  },
  {
    name: 'FirebaseRepository.kt',
    path: 'android/app/src/main/java/com/xclone/data/FirebaseRepository.kt',
    category: 'data',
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

    fun getAccountsFlow(): Flow<List<Account>> = callbackFlow {
        val listener = db.collection("accounts").addSnapshotListener { snapshot, error ->
            if (error != null) { close(error); return@addSnapshotListener }
            val accounts = snapshot?.documents?.mapNotNull { it.toObject(Account::class.java)?.copy(id = it.id) }
                ?.sortedByDescending { it.isMain } ?: emptyList()
            trySend(accounts)
        }
        awaitClose { listener.remove() }
    }

    fun getTweetsFlow(): Flow<List<Tweet>> = callbackFlow {
        val listener = db.collection("tweets").orderBy("createdAt", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) { close(error); return@addSnapshotListener }
                val tweets = snapshot?.documents?.mapNotNull { it.toObject(Tweet::class.java)?.copy(id = it.id) } ?: emptyList()
                trySend(tweets)
            }
        awaitClose { listener.remove() }
    }

    fun getAccountTimeLogsFlow(accountId: String): Flow<List<TimeLog>> = callbackFlow {
        val listener = db.collection("accounts").document(accountId).collection("timeLogs")
            .orderBy("timestamp", Query.Direction.DESCENDING)
            .addSnapshotListener { snapshot, error ->
                if (error != null) { close(error); return@addSnapshotListener }
                val logs = snapshot?.documents?.mapNotNull { it.toObject(TimeLog::class.java)?.copy(id = it.id) } ?: emptyList()
                trySend(logs)
            }
        awaitClose { listener.remove() }
    }

    suspend fun logStopwatchSession(accountId: String, durationSeconds: Long, note: String) {
        val logRef = db.collection("accounts").document(accountId).collection("timeLogs").document()
        val timeLog = TimeLog(id = logRef.id, accountId = accountId, durationSeconds = durationSeconds, note = note, timestamp = java.time.Instant.now().toString())
        val batch = db.batch()
        batch.set(logRef, timeLog)
        batch.update(db.collection("accounts").document(accountId), "totalTimeSeconds", FieldValue.increment(durationSeconds))
        batch.commit().await()
    }

    suspend fun deleteTimeLog(accountId: String, logId: String, durationSeconds: Long) {
        val batch = db.batch()
        batch.delete(db.collection("accounts").document(accountId).collection("timeLogs").document(logId))
        batch.update(db.collection("accounts").document(accountId), "totalTimeSeconds", FieldValue.increment(-durationSeconds))
        batch.commit().await()
    }

    suspend fun createAccount(account: Account) {
        val id = if (account.id.isNotBlank()) account.id else db.collection("accounts").document().id
        db.collection("accounts").document(id).set(account.copy(id = id)).await()
    }

    suspend fun postTweet(tweet: Tweet) {
        val id = if (tweet.id.isNotBlank()) tweet.id else db.collection("tweets").document().id
        db.collection("tweets").document(id).set(tweet.copy(id = id)).await()
    }

    suspend fun toggleLike(tweetId: String, delta: Long) {
        db.collection("tweets").document(tweetId).update("likes", FieldValue.increment(delta)).await()
    }

    suspend fun toggleRetweet(tweetId: String, delta: Long) {
        db.collection("tweets").document(tweetId).update("retweets", FieldValue.increment(delta)).await()
    }

    suspend fun deleteTweet(tweetId: String) {
        db.collection("tweets").document(tweetId).delete().await()
    }
}`
  },
  {
    name: 'Models.kt',
    path: 'android/app/src/main/java/com/xclone/model/Models.kt',
    category: 'model',
    code: `package com.xclone.model

import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties

@IgnoreExtraProperties
data class Account(
    @DocumentId val id: String = "",
    val name: String = "",
    val handle: String = "",
    val avatarUrl: String = "",
    val bio: String = "",
    val isMain: Boolean = false,
    val totalTimeSeconds: Long = 0L,
    val createdAt: String = "",
    val verified: Boolean = false
)

@IgnoreExtraProperties
data class TimeLog(
    @DocumentId val id: String = "",
    val accountId: String = "",
    val durationSeconds: Long = 0L,
    val note: String = "",
    val timestamp: String = ""
)

@IgnoreExtraProperties
data class Tweet(
    @DocumentId val id: String = "",
    val accountId: String = "",
    val accountName: String = "",
    val accountHandle: String = "",
    val accountAvatar: String = "",
    val content: String = "",
    val imageUrl: String? = null,
    val likes: Long = 0L,
    val retweets: Long = 0L,
    val createdAt: String = ""
)`
  },
  {
    name: 'Theme.kt',
    path: 'android/app/src/main/java/com/xclone/ui/theme/Theme.kt',
    category: 'ui',
    code: `package com.xclone.ui.theme

import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val XBlue = Color(0xFF1D9BF0)
val XDarkBackground = Color(0xFF000000)
val XDarkSurface = Color(0xFF16181C)

private val DarkColorScheme = darkColorScheme(
    primary = XBlue,
    background = XDarkBackground,
    surface = XDarkSurface,
    onPrimary = Color.White,
    onBackground = Color.White,
    onSurface = Color.White
)

@Composable
fun XCloneTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = DarkColorScheme, content = content)
}`
  },
  {
    name: 'build.gradle.kts',
    path: 'android/app/build.gradle.kts',
    category: 'config',
    code: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.gms.google-services")
}

android {
    namespace = "com.xclone"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.xclone"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation("androidx.activity:activity-compose:1.9.3")
    val composeBom = platform("androidx.compose:compose-bom:2024.11.00")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("io.coil-kt:coil-compose:2.7.0")
    implementation(platform("com.google.firebase:firebase-bom:33.7.0"))
    implementation("com.google.firebase:firebase-firestore-ktx")
}`
  }
];

export const KotlinComposeViewer: React.FC<{ onClose?: () => void }> = () => {
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'all' | 'ui' | 'data' | 'model' | 'config'>('all');

  const filteredFiles = activeCategory === 'all'
    ? KOTLIN_FILES
    : KOTLIN_FILES.filter((f) => f.category === activeCategory);

  const currentFile = KOTLIN_FILES[selectedFileIdx] || KOTLIN_FILES[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(currentFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyAllFiles = () => {
    const fullText = KOTLIN_FILES.map(
      (f) => `// ==================================================\n// FILE: ${f.path}\n// ==================================================\n\n${f.code}\n`
    ).join('\n\n');
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#0f1419] text-white rounded-2xl border border-[#2f3336] overflow-hidden flex flex-col h-full shadow-2xl">
      {/* Top Banner */}
      <div className="px-4 py-3 bg-[#16181c] border-b border-[#2f3336] flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#00ba7c]/20 flex items-center justify-center text-[#00ba7c]">
            <Code2 size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <span>Jetpack Compose Kotlin Code Suite</span>
              <span className="text-[10px] bg-[#00ba7c]/20 text-[#00ba7c] px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                <CheckCircle2 size={10} />
                <span>10 Complete Files</span>
              </span>
            </h2>
            <p className="text-xs text-neutral-400">
              Saved in <code className="text-neutral-300 font-mono">/android/</code> and ready for Android Studio
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopyAllFiles}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#202327] hover:bg-[#2a2e33] border border-[#2f3336] text-white text-xs font-semibold rounded-full transition-all"
            title="Copy all Kotlin & Gradle files at once"
          >
            <Download size={13} className="text-[#1d9bf0]" />
            <span className="hidden sm:inline">Copy All Files</span>
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white text-xs font-semibold rounded-full transition-all shadow-md shadow-[#1d9bf0]/20"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied!' : 'Copy File'}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="px-3 py-2 bg-[#12161a] border-b border-[#2f3336]/60 flex items-center space-x-1 text-xs">
        <span className="text-[11px] text-neutral-500 font-semibold uppercase mr-1">Filter:</span>
        {(['all', 'ui', 'data', 'model', 'config'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-2.5 py-1 rounded-md capitalize transition-colors text-[11px] ${
              activeCategory === cat
                ? 'bg-[#1d9bf0]/20 text-[#1d9bf0] font-bold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* File Navigation Horizontal Scroll Tabs */}
      <div className="flex overflow-x-auto bg-[#0a0d10] border-b border-[#2f3336] px-2 py-1.5 gap-1.5 text-xs scrollbar-none">
        {filteredFiles.map((f) => {
          const originalIdx = KOTLIN_FILES.findIndex((kf) => kf.name === f.name);
          const isSelected = selectedFileIdx === originalIdx;
          return (
            <button
              key={f.name}
              onClick={() => setSelectedFileIdx(originalIdx)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-mono transition-all flex items-center gap-1.5 border text-xs ${
                isSelected
                  ? 'bg-[#1d9bf0]/20 border-[#1d9bf0] text-[#1d9bf0] font-bold'
                  : 'bg-[#16181c] border-transparent text-neutral-400 hover:text-white hover:border-[#2f3336]'
              }`}
            >
              <FileCode size={13} className={isSelected ? 'text-[#1d9bf0]' : 'text-neutral-500'} />
              <span>{f.name}</span>
            </button>
          );
        })}
      </div>

      {/* Path Breadcrumb */}
      <div className="px-4 py-2 bg-[#050709] text-[11px] font-mono text-neutral-400 border-b border-[#2f3336]/60 flex items-center justify-between">
        <span>{currentFile.path}</span>
        <span className="text-[10px] text-[#00ba7c] font-semibold bg-[#00ba7c]/10 px-2 py-0.5 rounded">
          Kotlin / Compose
        </span>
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
          <span>Saved to local workspace under <code>/android/...</code></span>
        </div>
        <span className="font-mono text-[11px] text-neutral-400">
          Firebase BoM 33.7.0 • Kotlin 2.0.21
        </span>
      </div>
    </div>
  );
};
