package com.xclone.ui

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

/**
 * FeedScreen in Jetpack Compose
 * Displays tweets in real-time with image attachments and like/retweet actions.
 */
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
    var selectedTab by remember { mutableIntStateOf(0) }

    Scaffold(
        topBar = {
            Column(modifier = Modifier.background(Color.Black)) {
                // Top Identity & X logo row
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    AsyncImage(
                        model = activeAccount.avatarUrl,
                        contentDescription = "Active Avatar",
                        modifier = Modifier
                            .size(34.dp)
                            .clip(CircleShape)
                    )

                    // X text or icon
                    Text(
                        text = "𝕏",
                        color = Color.White,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Black
                    )

                    AssistChip(
                        onClick = { },
                        label = {
                            Text(
                                text = "@\${activeAccount.handle}",
                                color = Color(0xFF1D9BF0),
                                fontSize = 11.sp
                            )
                        }
                    )
                }

                // For You / Following TabRow
                TabRow(
                    selectedTabIndex = selectedTab,
                    containerColor = Color.Black,
                    contentColor = Color.White
                ) {
                    Tab(
                        selected = selectedTab == 0,
                        onClick = { selectedTab = 0 },
                        text = { Text("For you", fontWeight = FontWeight.Bold) }
                    )
                    Tab(
                        selected = selectedTab == 1,
                        onClick = { selectedTab = 1 },
                        text = { Text("Following", fontWeight = FontWeight.Bold) }
                    )
                }
            }
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = onOpenCompose,
                containerColor = Color(0xFF1D9BF0),
                contentColor = Color.White,
                shape = CircleShape
            ) {
                Icon(Icons.Default.Add, contentDescription = "Compose Tweet")
            }
        },
        containerColor = Color.Black
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            if (tweets.isEmpty()) {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(48.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "No posts yet. Tap '+' to share your first tweet!",
                            color = Color.Gray,
                            fontSize = 14.sp
                        )
                    }
                }
            } else {
                items(tweets, key = { it.id }) { tweet ->
                    TweetCard(
                        tweet = tweet,
                        canDelete = tweet.accountId == activeAccount.id || activeAccount.isMain,
                        onLike = { onLike(tweet.id) },
                        onRetweet = { onRetweet(tweet.id) },
                        onDelete = { onDeleteTweet(tweet.id) }
                    )
                    HorizontalDivider(color = Color(0xFF2F3336), thickness = 0.5.dp)
                }
            }
        }
    }
}

@Composable
fun TweetCard(
    tweet: Tweet,
    canDelete: Boolean,
    onLike: () -> Unit,
    onRetweet: () -> Unit,
    onDelete: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Author Avatar
        AsyncImage(
            model = tweet.accountAvatar,
            contentDescription = null,
            modifier = Modifier
                .size(42.dp)
                .clip(CircleShape)
        )

        Column(modifier = Modifier.weight(1f)) {
            // Header Line
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = tweet.accountName,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                        fontSize = 14.sp
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "@\${tweet.accountHandle}",
                        color = Color.Gray,
                        fontSize = 13.sp
                    )
                }

                if (canDelete) {
                    IconButton(
                        onClick = onDelete,
                        modifier = Modifier.size(24.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.DeleteOutline,
                            contentDescription = "Delete",
                            tint = Color.Gray,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(4.dp))

            // Body content
            if (tweet.content.isNotBlank()) {
                Text(
                    text = tweet.content,
                    color = Color.White,
                    fontSize = 14.sp,
                    lineHeight = 20.sp
                )
            }

            // Attached Image
            if (!tweet.imageUrl.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(8.dp))
                AsyncImage(
                    model = tweet.imageUrl,
                    contentDescription = "Post Image",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(200.dp)
                        .clip(RoundedCornerShape(16.dp))
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Action row: Reply, Retweet, Like, Share
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                // Reply
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.clickable { }
                ) {
                    Icon(
                        imageVector = Icons.Outlined.ChatBubbleOutline,
                        contentDescription = "Reply",
                        tint = Color.Gray,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(text = "0", color = Color.Gray, fontSize = 12.sp)
                }

                // Retweet
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.clickable { onRetweet() }
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Repeat,
                        contentDescription = "Retweet",
                        tint = if (tweet.retweets > 0) Color(0xFF00BA7C) else Color.Gray,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "\${tweet.retweets}",
                        color = if (tweet.retweets > 0) Color(0xFF00BA7C) else Color.Gray,
                        fontSize = 12.sp
                    )
                }

                // Like
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.clickable { onLike() }
                ) {
                    Icon(
                        imageVector = if (tweet.likes > 0) Icons.Default.Favorite else Icons.Outlined.FavoriteBorder,
                        contentDescription = "Like",
                        tint = if (tweet.likes > 0) Color(0xFFF4212E) else Color.Gray,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "\${tweet.likes}",
                        color = if (tweet.likes > 0) Color(0xFFF4212E) else Color.Gray,
                        fontSize = 12.sp
                    )
                }

                // Share
                Icon(
                    imageVector = Icons.Outlined.Share,
                    contentDescription = "Share",
                    tint = Color.Gray,
                    modifier = Modifier.size(16.dp)
                )
            }
        }
    }
}
