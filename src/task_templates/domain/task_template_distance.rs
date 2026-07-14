#[derive(Debug)]
pub struct TaskTemplateDistance(i32);

impl TaskTemplateDistance {
    pub fn parse(s: i32) -> Result<TaskTemplateDistance, String> {
        if s.is_positive() {
            Ok(Self(s))
        } else {
            Err(format!("{} is not a valid task template distance.", s))
        }
    }
}

impl AsRef<i32> for TaskTemplateDistance {
    fn as_ref(&self) -> &i32 {
        &self.0
    }
}
