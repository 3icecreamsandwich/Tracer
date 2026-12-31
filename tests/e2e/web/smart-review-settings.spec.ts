import { test, expect } from '@playwright/test'

test('global Spaced repetition changes supersede local overrides in both flashcard views', async ({ page }) => {
  await page.goto('/settings')
  const toggle = page.getByRole('switch', { name: 'Spaced repetition', exact: true })
  await expect(toggle).not.toBeChecked()
  await toggle.click()
  await expect(toggle).toBeChecked()

  await page.goto('/set/demo?mode=flashcards')
  await page.getByRole('button', { name: 'Flashcard settings', exact: true }).click()
  const localToggle = page.getByRole('menuitemcheckbox', { name: 'Spaced repetition' })
  await expect(localToggle).toHaveAttribute('aria-checked', 'true')
  await localToggle.click()
  await page.getByRole('button', { name: 'Flashcard settings', exact: true }).click()
  await expect(localToggle).toHaveAttribute('aria-checked', 'false')

  await page.goto('/settings')
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await toggle.click()
  await expect(toggle).toBeChecked()

  for (const path of ['/set/demo?mode=flashcards', '/set/demo-flashcards']) {
    await page.goto(path)
    await page.getByRole('button', { name: 'Flashcard settings', exact: true }).click()
    await expect(page.getByRole('menuitemcheckbox', { name: 'Spaced repetition' })).toHaveAttribute('aria-checked', 'true')
  }
})
