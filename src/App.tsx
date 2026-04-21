import { Alert, Card, Descriptions, Space, Typography } from 'antd'
import { placeholderToken, tsModuleLocation } from './demoMetadata'

function App() {
  const appRenderLocation = $FL$

  return (
    <div style={{ padding: 24 }}>
      <Card style={{ maxWidth: 860, margin: '0 auto' }}>
        <Space direction="vertical" size="large" style={{ display: 'flex' }}>
          <div>
            <Typography.Title level={3}>FileLine Placeholder plugin</Typography.Title>
            <Typography.Paragraph>
              在 <Typography.Text code>.ts</Typography.Text> 和{' '}
              <Typography.Text code>.tsx</Typography.Text> 里写{' '}
              <Typography.Text code>{placeholderToken}</Typography.Text>，构建时会替换成{' '}
              <Typography.Text code>绝对路径:行:列</Typography.Text>。
            </Typography.Paragraph>
          </div>

          <Alert
            showIcon
            type="info"
            message="页面只保留两处展示：一处来自 TSX 组件，一处来自普通 TS 模块。"
          />

          <Descriptions
            bordered
            column={1}
            items={[
              {
                key: 'tsx',
                label: 'TSX location',
                children: <Typography.Text copyable code>{appRenderLocation}</Typography.Text>,
              },
              {
                key: 'ts',
                label: 'TS location',
                children: <Typography.Text copyable code>{tsModuleLocation}</Typography.Text>,
              },
            ]}
          />

          <Typography.Paragraph>
            典型写法：
            <Typography.Text code style={{ marginLeft: 8 }}>
              {`const source = ${placeholderToken}`}
            </Typography.Text>
          </Typography.Paragraph>
        </Space>
      </Card>
    </div>
  )
}

export default App
