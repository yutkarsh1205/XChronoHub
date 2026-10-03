package com.xclone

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

    // Identify Main Account
    val mainAccount = accounts.firstOrNull { it.isMain } ?: accounts.firstOrNull()

    // Active Account state
    var activeAccount by remember { mutableStateOf<Account?>(null) }
    LaunchedEffect(accounts) {
        if (activeAccount == null && accounts.isNotEmpty()) {
            activeAccount = mainAccount
        } else if (activeAccount != null) {
            // Keep in sync with Firestore updates (e.g. totalTimeSeconds changes)
            val updated = accounts.find { it.id == activeAccount?.id }
            if (updated != null) activeAccount = updated
        }
    }

    // Selected Account for dedicated stopwatch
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
            NavigationBar(
                containerColor = Color.Black,
                contentColor = Color.White
            ) {
                NavigationBarItem(
                    selected = currentScreen == Screen.FEED,
                    onClick = { currentScreen = Screen.FEED },
                    icon = {
                        Icon(
                            if (currentScreen == Screen.FEED) Icons.Filled.Home else Icons.Outlined.Home,
                            contentDescription = "Home"
                        )
                    },
                    label = { Text("Home") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color.White,
                        unselectedIconColor = Color.Gray,
                        indicatorColor = Color.Transparent
                    )
                )

                NavigationBarItem(
                    selected = currentScreen == Screen.STOPWATCH,
                    onClick = { currentScreen = Screen.STOPWATCH },
                    icon = {
                        Icon(
                            if (currentScreen == Screen.STOPWATCH) Icons.Filled.Timer else Icons.Outlined.Timer,
                            contentDescription = "Stopwatch"
                        )
                    },
                    label = { Text("Stopwatch") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color(0xFF1D9BF0),
                        unselectedIconColor = Color.Gray,
                        indicatorColor = Color.Transparent
                    )
                )

                NavigationBarItem(
                    selected = currentScreen == Screen.DASHBOARD,
                    onClick = { currentScreen = Screen.DASHBOARD },
                    icon = {
                        Icon(
                            if (currentScreen == Screen.DASHBOARD) Icons.Filled.Dashboard else Icons.Outlined.Dashboard,
                            contentDescription = "Dashboard"
                        )
                    },
                    label = { Text("Dashboard") },
                    colors = NavigationBarItemDefaults.colors(
                        selectedIconColor = Color.White,
                        unselectedIconColor = Color.Gray,
                        indicatorColor = Color.Transparent
                    )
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
                    onLike = { tweetId ->
                        coroutineScope.launch { repository.toggleLike(tweetId, 1) }
                    },
                    onRetweet = { tweetId ->
                        coroutineScope.launch { repository.toggleRetweet(tweetId, 1) }
                    },
                    onDeleteTweet = { tweetId ->
                        coroutineScope.launch { repository.deleteTweet(tweetId) }
                    },
                    onOpenCompose = { showComposeModal = true }
                )

                Screen.STOPWATCH -> AccountStopwatchScreen(
                    targetAccount = stopwatchTargetAccount,
                    activeAccount = currentActive,
                    timeLogs = timeLogs,
                    onAddLogToTotal = { duration, note ->
                        coroutineScope.launch {
                            repository.logStopwatchSession(
                                accountId = stopwatchTargetAccount.id,
                                durationSeconds = duration,
                                note = note
                            )
                        }
                    },
                    onDiscardLog = {
                        // Discarded without saving to Firestore
                    },
                    onDeleteExistingLog = { log ->
                        coroutineScope.launch {
                            repository.deleteTimeLog(
                                accountId = stopwatchTargetAccount.id,
                                logId = log.id,
                                durationSeconds = log.durationSeconds
                            )
                        }
                    },
                    onSwitchToMainAccount = {
                        if (mainAccount != null) activeAccount = mainAccount
                    }
                )

                Screen.DASHBOARD -> DashboardScreen(
                    accounts = accounts,
                    mainAccount = mainAccount,
                    onCreateAccount = { name, handle, bio ->
                        coroutineScope.launch {
                            val newAccount = Account(
                                name = name,
                                handle = handle,
                                bio = bio,
                                avatarUrl = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
                                isMain = false,
                                totalTimeSeconds = 0L,
                                createdAt = java.time.Instant.now().toString()
                            )
                            repository.createAccount(newAccount)
                        }
                    },
                    onOpenStopwatch = { acc ->
                        selectedStopwatchAccountId = acc.id
                        // Switch to main account if needed since only main account has stopwatch rights
                        if (mainAccount != null) activeAccount = mainAccount
                        currentScreen = Screen.STOPWATCH
                    },
                    onSwitchActiveAccount = { acc ->
                        activeAccount = acc
                        currentScreen = Screen.FEED
                    }
                )
            }

            // Compose Tweet Modal Sheet
            if (showComposeModal) {
                TweetComposeScreen(
                    activeAccount = currentActive,
                    onDismiss = { showComposeModal = false },
                    onPostTweet = { content, imageUri ->
                        coroutineScope.launch {
                            val tweet = com.xclone.model.Tweet(
                                accountId = currentActive.id,
                                accountName = currentActive.name,
                                accountHandle = currentActive.handle,
                                accountAvatar = currentActive.avatarUrl,
                                content = content,
                                imageUrl = imageUri?.toString(),
                                createdAt = java.time.Instant.now().toString()
                            )
                            repository.postTweet(tweet)
                            showComposeModal = false
                        }
                    }
                )
            }
        }
    }
}
