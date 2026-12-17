import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('opens a public case, follows linked evidence and keeps triage notes separate', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const external: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).hostname.endsWith('supabase.co')) external.push(request.method())
  })
  await page.goto('/demo')
  await expect(page).toHaveURL(/\/demo$/)
  const inspector = page.getByRole('region', { name: 'Event details' })
  await expect(inspector).toContainText('T1059.001')
  await page.getByRole('button', { name: 'Raw JSON' }).click()
  const process = JSON.parse(await inspector.locator('pre').innerText())
  await page.getByRole('button', { name: /Outbound connection/ }).click()
  const connection = JSON.parse(await inspector.locator('pre').innerText())
  expect(connection.EventID).toBe(3)
  expect(connection.ProcessGuid).toEqual(process.ProcessGuid)
  await page.getByRole('button', { name: 'Summary' }).click()
  await expect(inspector).toContainText('Context only')
  await page.getByRole('button', { name: /whoami.exe PID/ }).click()
  await expect(inspector).toContainText('T1033')

  await page.getByLabel('Escalate', { exact: true }).check()
  const notes = page.getByLabel('Evidence and next steps')
  await notes.fill('Check the message.\n# forged heading')
  await page.getByRole('link', { name: /Month-end export/ }).click()
  await expect(page.getByRole('heading', { name: 'A second Word alert' })).toBeVisible()
  await expect(notes).toHaveValue('')
  await expect(inspector).toContainText('T1059.001')
  await page.getByRole('button', { name: /Approved month-end export/ }).click()
  await expect(inspector).toContainText('CHG-2846')
  await page.getByRole('link', { name: /Invoice attachment/ }).click()
  await expect(page.getByRole('heading', { name: 'Word launched PowerShell' })).toBeVisible()
  await expect(notes).toHaveValue('Check the message.\n# forged heading')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export report' }).click()
  const result = await readFile(await (await download).path(), 'utf-8')
  expect(result).toContain('Escalate')
  expect(result).toContain('Check the message.')
  expect(result).not.toContain('\n# forged heading')
  expect(result).not.toContain('CHG-2846')
  expect(result).toContain('| Detector matches | 2 |')
  expect(external).toEqual([])
  expect(errors).toEqual([])
})

test('reopens a downloaded case in the public lab without workspace access', async ({ page }) => {
  const network: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET' || new URL(request.url()).hostname.endsWith('supabase.co')) {
      network.push(request.method())
    }
  })
  await page.goto('/demo/month-end')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Event JSON' }).click()
  const file = await download
  await page.getByRole('link', { name: /Helpdesk session/ }).click()
  await expect(page.getByRole('heading', { name: 'Who ran whoami?' })).toBeVisible()
  await page.getByLabel('Evidence and next steps').fill('Check support roster')
  await expect(page.getByLabel('Evidence and next steps')).toHaveValue('Check support roster')
  await page.getByRole('link', { name: 'Open in lab' }).click()
  await expect(page.getByText('support.json')).toBeVisible()
  await expect(page.getByText('User discovery with whoami', { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Rule studio' }).click()
  await expect(page.getByLabel('Detection hypothesis')).toHaveValue('3')
  await page.getByRole('tab', { name: 'Evidence' }).click()
  await page.getByLabel('Load local event file').setInputFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/json',
    buffer: await readFile(await file.path()),
  })
  await expect(page.getByText('month-end.json')).toBeVisible()
  await page.getByRole('button', { name: 'Restore case file' }).click()
  await expect(page.getByText('support.json')).toBeVisible()
  await page.getByRole('link', { name: 'Back to case' }).click()
  await expect(page.getByRole('heading', { name: 'Who ran whoami?' })).toBeVisible()
  await expect(page.getByLabel('Evidence and next steps')).toHaveValue('Check support roster')
  expect(network).toEqual([])
})

test('keeps process selection, raw records and the decision reachable on small screens', async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/demo/support')
    await page.getByRole('button', { name: /cmd.exe PID/ }).click()
    await page.getByRole('button', { name: 'Raw JSON' }).click()
    await expect(page.locator('pre')).toContainText('ParentProcessGuid')
    await page.getByText('Compare with the case review').click()
    await expect(page.getByRole('heading', { name: 'Investigate further' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('compares event timing and follows the process across two records', async ({ page }) => {
  await page.goto('/demo/invoice')
  const timeline = page.getByRole('region', { name: 'Event timeline' })
  const details = page.getByRole('region', { name: 'Event details' })
  await timeline.getByRole('button', { name: 'Elapsed' }).click()
  await expect(timeline.getByRole('button', { name: /powershell.exe started/ })).toContainText('+9s')
  await details.getByRole('button', { name: /Network event/ }).click()
  await expect(details).toContainText('192.0.2.44')
  await expect(timeline.getByRole('button', { name: /Outbound connection/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await details.getByRole('button', { name: /Process start/ }).click()
  await expect(details).toContainText('T1059.001')
  await timeline.getByRole('button', { name: 'UTC' }).click()
  await expect(timeline.getByRole('button', { name: /powershell.exe started/ })).toContainText(
    '09:14:11',
  )
  await page.getByRole('link', { name: /Open in lab/ }).click()
  await expect(page.getByRole('link', { name: /T1059.001/ })).toHaveAttribute(
    'href',
    'https://attack.mitre.org/techniques/T1059/001/',
  )
})
