import { useState } from 'react'

import { Input } from '@/components/ui/input'
import { useAddDishMutation } from '@/hooks/mutations/useAddDishMutation'
import { ADD_DISH_ID } from '@/lib/dishes'

export function AddDish() {
  const [text, setText] = useState('')
  const { mutate, isPending } = useAddDishMutation()

  return (
    <form
      className="border-b p-2"
      onSubmit={event => {
        event.preventDefault()
        if (!text.trim() || isPending) return
        // It stays in the field if it couldn't be added
        mutate(text, { onSuccess: () => setText('') })
      }}
    >
      <Input
        id={ADD_DISH_ID}
        aria-label="New dish"
        placeholder="Drop something in the sink"
        value={text}
        onChange={event => setText(event.target.value)}
      />
    </form>
  )
}
