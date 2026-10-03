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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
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
    mainAccount: Account?,
    onCreateAccount: (name: String, handle: String, bio: String) -> Unit,
    onOpenStopwatch: (account: Account) -> Unit,
    onSwitchActiveAccount: (account: Account) -> Unit
) {
    var showCreateModal by remember { mutableStateOf(false) }
    var nameInput by remember { mutableStateOf("") }
    var handleInput by remember { mutableStateOf("") }
    var bioInput by remember { mutableStateOf("") }

    val totalStopwatchSeconds = accounts.sumOf { it.totalTimeSeconds }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = "Main Account Dashboard",
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                },
                actions = {
                    Button(
                        onClick = { showCreateModal = true },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0)),
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier.padding(end = 8.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Add Account", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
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
            // Master Controller Banner
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF16181C)),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Default.CheckCircle,
                                contentDescription = null,
                                tint = Color(0xFF1D9BF0),
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "Master Account: @\${mainAccount?.handle ?: "master_admin"}",
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                                fontSize = 14.sp
                            )
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Only this main account can access individual account stopwatches and create new sub-accounts.",
                            color = Color.LightGray,
                            fontSize = 12.sp
                        )

                        Spacer(modifier = Modifier.height(14.dp))

                        // Stats Summary Row
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Card(
                                modifier = Modifier.weight(1f),
                                colors = CardDefaults.cardColors(containerColor = Color(0xFF202327)),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Text("Profiles", color = Color.Gray, fontSize = 11.sp)
                                    Text(
                                        text = "\${accounts.size}",
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White,
                                        fontSize = 18.sp
                                    )
                                }
                            }

                            Card(
                                modifier = Modifier.weight(1.5f),
                                colors = CardDefaults.cardColors(containerColor = Color(0xFF202327)),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Text("Total Logged Time", color = Color.Gray, fontSize = 11.sp)
                                    Text(
                                        text = formatSecondsToReadable(totalStopwatchSeconds),
                                        fontWeight = FontWeight.Bold,
                                        color = Color(0xFF1D9BF0),
                                        fontSize = 16.sp,
                                        fontFamily = FontFamily.Monospace
                                    )
                                }
                            }
                        }
                    }
                }
            }

            item {
                Text(
                    text = "Managed Accounts (\${accounts.size})",
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    fontSize = 15.sp
                )
            }

            // List of managed accounts
            items(accounts, key = { it.id }) { account ->
                AccountItemCard(
                    account = account,
                    onOpenStopwatch = { onOpenStopwatch(account) },
                    onSwitch = { onSwitchActiveAccount(account) }
                )
            }
        }
    }

    // Modal to create new account
    if (showCreateModal) {
        AlertDialog(
            onDismissRequest = { showCreateModal = false },
            containerColor = Color(0xFF16181C),
            title = {
                Text("Create New Account", fontWeight = FontWeight.Bold, color = Color.White)
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    OutlinedTextField(
                        value = nameInput,
                        onValueChange = { nameInput = it },
                        label = { Text("Display Name") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = handleInput,
                        onValueChange = { handleInput = it },
                        label = { Text("Handle (e.g. dev_updates)") },
                        prefix = { Text("@") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = bioInput,
                        onValueChange = { bioInput = it },
                        label = { Text("Bio / Purpose") },
                        modifier = Modifier.fillMaxWidth()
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
                    Text("Create Profile")
                }
            },
            dismissButton = {
                TextButton(onClick = { showCreateModal = false }) {
                    Text("Cancel", color = Color.Gray)
                }
            }
        )
    }
}

@Composable
fun AccountItemCard(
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
                    modifier = Modifier
                        .size(46.dp)
                        .clip(CircleShape)
                )
                Spacer(modifier = Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(account.name, fontWeight = FontWeight.Bold, color = Color.White)
                        if (account.isMain) {
                            Spacer(modifier = Modifier.width(6.dp))
                            AssistChip(
                                onClick = {},
                                label = { Text("MAIN", fontSize = 10.sp) }
                            )
                        }
                    }
                    Text("@\${account.handle}", color = Color.Gray, fontSize = 12.sp)
                }
            }

            if (account.bio.isNotBlank()) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(account.bio, color = Color.LightGray, fontSize = 12.sp)
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Total Stopwatch Time
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF202327), RoundedCornerShape(10.dp))
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Stopwatch Total:", color = Color.Gray, fontSize = 12.sp)
                Text(
                    text = formatSecondsToReadable(account.totalTimeSeconds),
                    color = Color(0xFF1D9BF0),
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    fontFamily = FontFamily.Monospace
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
                    Text("Stopwatch", fontSize = 12.sp)
                }

                Button(
                    onClick = onSwitch,
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0))
                ) {
                    Text("Post Tweet", fontSize = 12.sp)
                }
            }
        }
    }
}
