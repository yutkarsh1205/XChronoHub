package com.xclone.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.outlined.Image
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

/**
 * Compose Post Screen in Jetpack Compose
 * Allows picking an image and writing tweets up to 280 characters.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TweetComposeScreen(
    activeAccount: Account,
    onDismiss: () -> Unit,
    onPostTweet: (content: String, imageUri: Uri?) -> Unit
) {
    var content by remember { mutableStateOf("") }
    var selectedImageUri by remember { mutableStateOf<Uri?>(null) }
    var isPosting by remember { mutableStateOf(false) }

    // Android Photo Picker
    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        selectedImageUri = uri
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { },
                navigationIcon = {
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White)
                    }
                },
                actions = {
                    Button(
                        onClick = {
                            if (content.isNotBlank() || selectedImageUri != null) {
                                isPosting = true
                                onPostTweet(content, selectedImageUri)
                            }
                        },
                        enabled = !isPosting && (content.isNotBlank() || selectedImageUri != null),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1D9BF0)),
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier.padding(end = 12.dp)
                    ) {
                        Text(
                            text = if (isPosting) "Posting..." else "Post",
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Black)
            )
        },
        bottomBar = {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color.Black)
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = { photoPickerLauncher.launch("image/*") }) {
                    Icon(
                        imageVector = Icons.Outlined.Image,
                        contentDescription = "Attach Photo",
                        tint = Color(0xFF1D9BF0),
                        modifier = Modifier.size(24.dp)
                    )
                }

                Text(
                    text = "\${280 - content.length}",
                    color = if (content.length > 260) Color(0xFFF4212E) else Color.Gray,
                    fontSize = 12.sp
                )
            }
        },
        containerColor = Color.Black
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                AsyncImage(
                    model = activeAccount.avatarUrl,
                    contentDescription = null,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                )

                Column(modifier = Modifier.weight(1f)) {
                    // Account badge
                    AssistChip(
                        onClick = {},
                        label = {
                            Text(
                                text = "Posting as @\${activeAccount.handle}",
                                color = Color(0xFF1D9BF0),
                                fontSize = 11.sp
                            )
                        }
                    )

                    TextField(
                        value = content,
                        onValueChange = { if (it.length <= 280) content = it },
                        placeholder = { Text("What is happening?!", color = Color.Gray) },
                        colors = TextFieldDefaults.colors(
                            focusedContainerColor = Color.Transparent,
                            unfocusedContainerColor = Color.Transparent,
                            focusedTextColor = Color.White,
                            unfocusedTextColor = Color.White,
                            focusedIndicatorColor = Color.Transparent,
                            unfocusedIndicatorColor = Color.Transparent
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )

                    // Image Preview
                    if (selectedImageUri != null) {
                        Spacer(modifier = Modifier.height(12.dp))
                        Box {
                            AsyncImage(
                                model = selectedImageUri,
                                contentDescription = "Selected Media",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(220.dp)
                                    .clip(RoundedCornerShape(16.dp))
                            )

                            IconButton(
                                onClick = { selectedImageUri = null },
                                modifier = Modifier
                                    .align(Alignment.TopEnd)
                                    .padding(8.dp)
                                    .background(Color.Black.copy(alpha = 0.7f), CircleShape)
                            ) {
                                Icon(Icons.Default.Close, contentDescription = "Remove", tint = Color.White)
                            }
                        }
                    }
                }
            }
        }
    }
}
