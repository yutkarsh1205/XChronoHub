package com.xclone.ui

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

/**
 * Dedicated Account Stopwatch Screen in Jetpack Compose
 * Accessible ONLY from the Main Account.
 * Prompts user to ADD or DELETE log when stopped.
 */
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
    // Permission guard: Only main account can operate stopwatches
    if (!activeAccount.isMain) {
        RestrictedStopwatchView(
            activeAccount = activeAccount,
            onSwitchToMain = onSwitchToMainAccount
        )
        return
    }

    var isRunning by remember { mutableStateOf(false) }
    var elapsedMillis by remember { mutableStateOf(0L) }
    var showConfirmDialog by remember { mutableStateOf(false) }
    var stoppedSeconds by remember { mutableStateOf(0L) }
    var sessionNote by remember { mutableStateOf("") }

    // High precision Coroutine Loop (~60fps updates)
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
                title = {
                    Column {
                        Text(
                            text = "Stopwatch: @\${targetAccount.handle}",
                            fontWeight = FontWeight.Bold,
                            fontSize = 18.sp
                        )
                        Text(
                            text = "Main Account Controller Mode",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF1D9BF0)
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Color.Black,
                    titleContentColor = Color.White
                )
            )
        },
        containerColor = Color.Black
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Lifetime Account Total Time Card
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 12.dp),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF16181C)),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                text = "Account Lifetime Logged Total",
                                color = Color.Gray,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = formatSecondsToReadable(targetAccount.totalTimeSeconds),
                                color = Color(0xFF1D9BF0),
                                fontSize = 22.sp,
                                fontWeight = FontWeight.Bold,
                                fontFamily = FontFamily.Monospace
                            )
                        }

                        Icon(
                            imageVector = Icons.Default.Timer,
                            contentDescription = null,
                            tint = Color(0xFF1D9BF0),
                            modifier = Modifier.size(28.dp)
                        )
                    }
                }
            }

            // Big Chronometer Display
            item {
                Spacer(modifier = Modifier.height(16.dp))
                Box(
                    modifier = Modifier
                        .size(250.dp)
                        .background(Color(0xFF16181C), shape = CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = if (isRunning) "RECORDING" else if (elapsedMillis > 0) "PAUSED" else "READY",
                            color = if (isRunning) Color(0xFF00BA7C) else Color.Gray,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 2.sp
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = String.format("%02d:%02d:%02d", hours, minutes, seconds),
                            color = Color.White,
                            fontSize = 38.sp,
                            fontWeight = FontWeight.Black,
                            fontFamily = FontFamily.Monospace
                        )
                        Text(
                            text = String.format(".%02d", hundredths),
                            color = Color(0xFF1D9BF0),
                            fontSize = 24.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = FontFamily.Monospace
                        )
                    }
                }
            }

            // Stopwatch Control Buttons
            item {
                Spacer(modifier = Modifier.height(28.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    // Play / Pause Button
                    if (!isRunning) {
                        Button(
                            onClick = { isRunning = true },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF00BA7C)),
                            shape = RoundedCornerShape(30.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(52.dp)
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = "Start")
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = if (elapsedMillis > 0) "Resume" else "Start",
                                fontWeight = FontWeight.Bold
                            )
                        }
                    } else {
                        Button(
                            onClick = { isRunning = false },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFFAC33)),
                            shape = RoundedCornerShape(30.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(52.dp)
                        ) {
                            Icon(Icons.Default.Pause, contentDescription = "Pause", tint = Color.Black)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(text = "Pause", fontWeight = FontWeight.Bold, color = Color.Black)
                        }
                    }

                    // STOP BUTTON: Stops timer & triggers Add or Delete prompt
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
                        shape = RoundedCornerShape(30.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(52.dp)
                    ) {
                        Icon(Icons.Default.Stop, contentDescription = "Stop")
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(text = "Stop", fontWeight = FontWeight.Bold)
                    }

                    // Reset Button
                    IconButton(
                        onClick = {
                            isRunning = false
                            elapsedMillis = 0L
                        },
                        enabled = elapsedMillis > 0
                    ) {
                        Icon(
                            imageVector = Icons.Default.Refresh,
                            contentDescription = "Reset",
                            tint = if (elapsedMillis > 0) Color.White else Color.DarkGray
                        )
                    }
                }
            }

            // Past Logs Header
            item {
                Spacer(modifier = Modifier.height(32.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Logged Sessions (\${timeLogs.size})",
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                        fontSize = 15.sp
                    )
                    Text(
                        text = "@\${targetAccount.handle}",
                        color = Color.Gray,
                        fontSize = 13.sp
                    )
                }
                Spacer(modifier = Modifier.height(10.dp))
            }

            // Time Log Items List
            if (timeLogs.isEmpty()) {
                item {
                    Text(
                        text = "No sessions logged yet. Run the stopwatch above and click Stop!",
                        color = Color.Gray,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(vertical = 24.dp)
                    )
                }
            } else {
                items(timeLogs, key = { it.id }) { log ->
                    TimeLogCard(
                        log = log,
                        onDelete = { onDeleteExistingLog(log) }
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                }
            }
        }
    }

    // MANDATORY PROMPT: WHEN STOPPED, ASK TO ADD OR DELETE THE LOG
    if (showConfirmDialog) {
        AlertDialog(
            onDismissRequest = { /* Require deliberate button click */ },
            containerColor = Color(0xFF16181C),
            title = {
                Text(
                    text = "Stopwatch Stopped",
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
            },
            text = {
                Column {
                    Text(
                        text = "Session duration: \${formatSecondsToReadable(stoppedSeconds)}",
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF1D9BF0),
                        fontSize = 15.sp
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Do you want to ADD this log to @\${targetAccount.handle}'s total, or DELETE / DISCARD it?",
                        color = Color.LightGray,
                        fontSize = 13.sp
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    OutlinedTextField(
                        value = sessionNote,
                        onValueChange = { sessionNote = it },
                        label = { Text("Session Note (Optional)") },
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedTextColor = Color.White,
                            unfocusedTextColor = Color.White,
                            focusedBorderColor = Color(0xFF1D9BF0),
                            unfocusedBorderColor = Color(0xFF2F3336)
                        ),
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
                    }
                ) {
                    Text("Delete / Discard", color = Color(0xFFF4212E))
                }
            }
        )
    }
}

@Composable
fun TimeLogCard(log: TimeLog, onDelete: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF202327)),
        shape = RoundedCornerShape(12.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = "+ \${formatSecondsToReadable(log.durationSeconds)}",
                    color = Color(0xFF00BA7C),
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    fontFamily = FontFamily.Monospace
                )
                if (log.note.isNotBlank()) {
                    Text(
                        text = log.note,
                        color = Color.LightGray,
                        fontSize = 12.sp
                    )
                }
            }

            IconButton(onClick = onDelete) {
                Icon(
                    imageVector = Icons.Default.DeleteOutline,
                    contentDescription = "Delete",
                    tint = Color(0xFFF4212E)
                )
            }
        }
    }
}

@Composable
fun RestrictedStopwatchView(activeAccount: Account, onSwitchToMain: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(
            imageVector = Icons.Default.Lock,
            contentDescription = null,
            tint = Color(0xFFFFAC33),
            modifier = Modifier.size(56.dp)
        )
        Spacer(modifier = Modifier.height(16.dp))
        Text(
            text = "Stopwatch Access Restricted",
            fontSize = 20.sp,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = "Stopwatches can only be controlled by the Main Account. You are currently acting as @\${activeAccount.handle}.",
            color = Color.Gray,
            fontSize = 13.sp,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center
        )
        Spacer(modifier = Modifier.height(24.dp))
        Button(
            onClick = onSwitchToMain,
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0))
        ) {
            Text("Switch to Main Account", fontWeight = FontWeight.Bold)
        }
    }
}

fun formatSecondsToReadable(totalSeconds: Long): String {
    val h = totalSeconds / 3600
    val m = (totalSeconds % 3600) / 60
    val s = totalSeconds % 60
    return if (h > 0) String.format("%dh %02dm %02ds", h, m, s) else String.format("%02dm %02ds", m, s)
}
