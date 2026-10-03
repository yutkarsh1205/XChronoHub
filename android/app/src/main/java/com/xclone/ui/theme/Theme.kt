package com.xclone.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val XBlue = Color(0xFF1D9BF0)
val XDarkBackground = Color(0xFF000000)
val XDarkSurface = Color(0xFF16181C)
val XDarkCard = Color(0xFF202327)
val XBorder = Color(0xFF2F3336)
val XGreen = Color(0xFF00BA7C)
val XRed = Color(0xFFF4212E)

private val DarkColorScheme = darkColorScheme(
    primary = XBlue,
    secondary = XGreen,
    tertiary = XRed,
    background = XDarkBackground,
    surface = XDarkSurface,
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = Color.White,
    onSurface = Color.White
)

@Composable
fun XCloneTheme(
    darkTheme: Boolean = true, // Default to true for X dark mode aesthetic
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = DarkColorScheme,
        typography = Typography(),
        content = content
    )
}
