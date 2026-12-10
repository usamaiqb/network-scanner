package com.networkscanner.app.ui.expressive

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.TopAppBarScrollBehavior
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.text.style.TextOverflow

/**
 * The collapsing large top bar used on every polished screen.
 *
 * Two things the caller must still do, because they cannot be done from in here:
 *  1. `Modifier.nestedScroll(scrollBehavior.nestedScrollConnection)` on the Scaffold
 *  2. `containerColor = MaterialTheme.colorScheme.surfaceContainerLowest` on the Scaffold,
 *     so the bar and the screen behind it share a ground
 *
 * ```
 * val scrollBehavior = rememberExpressiveScrollBehavior()
 * Scaffold(
 *     modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
 *     containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
 *     topBar = {
 *         CollapsingLargeTopBar("Settings", scrollBehavior, onNavigateBack = onBack)
 *     }
 * ) { padding -> ... }
 * ```
 *
 * The title is start-aligned: a centred title in a large bar has nowhere to travel as the
 * bar collapses, which is the whole point of the pattern.
 *
 * The title wraps to [titleMaxLines] lines and then ellipsises. Two by default, because a
 * screen title is usually a short literal that fits on one line in English and needs a second
 * one in a longer locale - clipping "Custom Ports" to an ellipsis in Russian would be worse
 * than letting it wrap.
 *
 * Pass `titleMaxLines = 1` when the title is *data* rather than a literal: network-scanner's
 * detail screen puts the device's own name there, which can be a full hostname, and letting
 * that wrap makes the bar change height as the user navigates between devices.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun rememberExpressiveScrollBehavior(): TopAppBarScrollBehavior =
    TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CollapsingLargeTopBar(
    title: String,
    scrollBehavior: TopAppBarScrollBehavior,
    modifier: Modifier = Modifier,
    onNavigateBack: (() -> Unit)? = null,
    navigateBackDescription: String = "Back",
    titleMaxLines: Int = 2,
    actions: @Composable () -> Unit = {}
) {
    LargeTopAppBar(
        modifier = modifier,
        title = {
            Text(
                text = title,
                maxLines = titleMaxLines,
                overflow = TextOverflow.Ellipsis
            )
        },
        navigationIcon = {
            if (onNavigateBack != null) {
                IconButton(onClick = onNavigateBack) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = navigateBackDescription
                    )
                }
            }
        },
        actions = { actions() },
        // topAppBarColors, not largeTopAppBarColors: the size-specific factories were
        // deprecated in Material3 1.4 and all collapse onto this one.
        colors = TopAppBarDefaults.topAppBarColors(
            containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
            scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainerHigh
        ),
        scrollBehavior = scrollBehavior
    )
}

/**
 * A small top bar whose title only appears once the screen's own heading has scrolled
 * under it.
 *
 * For screens that open on a header which already names the subject, such as the device
 * detail screen: a large bar there repeats the name a few centimetres above itself. With
 * this bar the header is the big title, and the bar picks the name up when the header
 * leaves, the way contact and profile screens do. The caller decides [showTitle], since
 * only it knows where its heading is.
 *
 * The title stays in the tree while hidden, so screen readers still announce it.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FadingTitleTopBar(
    title: String,
    showTitle: Boolean,
    modifier: Modifier = Modifier,
    onNavigateBack: (() -> Unit)? = null,
    navigateBackDescription: String = "Back",
    actions: @Composable () -> Unit = {}
) {
    val titleAlpha by animateFloatAsState(
        targetValue = if (showTitle) 1f else 0f,
        label = "topBarTitleAlpha"
    )
    // Matches CollapsingLargeTopBar: flush with the screen until content scrolls under.
    val containerColor by animateColorAsState(
        targetValue = if (showTitle) MaterialTheme.colorScheme.surfaceContainerHigh
        else MaterialTheme.colorScheme.surfaceContainerLowest,
        label = "topBarContainer"
    )
    TopAppBar(
        modifier = modifier,
        title = {
            Text(
                text = title,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.alpha(titleAlpha)
            )
        },
        navigationIcon = {
            if (onNavigateBack != null) {
                IconButton(onClick = onNavigateBack) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = navigateBackDescription
                    )
                }
            }
        },
        actions = { actions() },
        colors = TopAppBarDefaults.topAppBarColors(
            containerColor = containerColor,
            scrolledContainerColor = containerColor
        )
    )
}
