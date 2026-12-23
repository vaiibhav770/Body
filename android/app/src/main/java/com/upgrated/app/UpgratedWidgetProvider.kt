package com.upgrated.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class UpgratedWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (widgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, widgetId)
        }
    }

    companion object {
        const val PREFS_NAME = "upgrated_widget_prefs"
        const val KEY_STREAK = "streak_days"
        const val KEY_REPS = "reps_today"
        const val KEY_TODAY_LOGGED = "today_logged"

        fun refreshAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, UpgratedWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateWidget(context, manager, id)
            }
        }

        private fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val streak = prefs.getInt(KEY_STREAK, 0)
            val reps = prefs.getInt(KEY_REPS, 0)
            val todayLogged = prefs.getBoolean(KEY_TODAY_LOGGED, false)

            val views = RemoteViews(context.packageName, R.layout.widget_upgrated)
            views.setTextViewText(R.id.widgetStreakValue, streak.toString())
            views.setTextViewText(R.id.widgetRepsValue, reps.toString())
            views.setTextViewText(
                R.id.widgetStatusDot,
                if (todayLogged) "● DONE" else "○ LOG"
            )
            views.setTextColor(
                R.id.widgetStatusDot,
                if (todayLogged) 0xFFB6FF2E.toInt() else 0xFF98A2B3.toInt()
            )

            // Tap anywhere on widget to launch upgrated
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widgetRoot, pendingIntent)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
