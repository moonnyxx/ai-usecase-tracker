import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Loads the department list from the database (for dropdowns).
// Usage: const { departments, error } = useDepartments()
export function useDepartments() {
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError('Could not load departments: ' + error.message)
        else setDepartments(data)
      })
  }, [])

  return { departments, error }
}
