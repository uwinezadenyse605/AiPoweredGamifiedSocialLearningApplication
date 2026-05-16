package com.data.ai.aiquizapp.ui.mission.components

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp

@Composable
fun ConsequenceSheet(consequenceText: String = "You decoded the phrase and unlocked the lesson.") {
    Column(modifier = Modifier.fillMaxWidth().padding(8.dp)) {
        Text(consequenceText, style = MaterialTheme.typography.bodyLarge)
    }
}

@Preview(showBackground = true)
@Composable
fun ConsequenceSheetPreview() {
    ConsequenceSheet()
}
